<?php
function dreamhome_imds_credentials(): array
{
    static $c = null;
    if ($c !== null) {
        return $c;
    }

    $o = shell_exec('HOME=/tmp AWS_CONFIG_FILE=/dev/null aws configure export-credentials --format env-no-export 2>/dev/null');
    if (is_string($o) && trim($o) !== '') {
        $env = parse_ini_string($o);
        if (is_array($env) && !empty($env['AWS_ACCESS_KEY_ID']) && !empty($env['AWS_SECRET_ACCESS_KEY'])) {
            return $c = [
                'key'    => trim($env['AWS_ACCESS_KEY_ID']),
                'secret' => trim($env['AWS_SECRET_ACCESS_KEY']),
                'token'  => trim($env['AWS_SESSION_TOKEN'] ?? ''),
            ];
        }
    }

    return $c = [];
}

function dreamhome_s3_config(): array
{
    $bucket = getenv('AWS_S3_BUCKET') ?: ($_SERVER['AWS_S3_BUCKET'] ?? '');
    $region = getenv('AWS_REGION') ?: (getenv('AWS_DEFAULT_REGION') ?: ($_SERVER['AWS_REGION'] ?? 'us-east-1'));
    $key    = getenv('AWS_ACCESS_KEY_ID') ?: ($_SERVER['AWS_ACCESS_KEY_ID'] ?? '');
    $secret = getenv('AWS_SECRET_ACCESS_KEY') ?: ($_SERVER['AWS_SECRET_ACCESS_KEY'] ?? '');
    $token  = getenv('AWS_SESSION_TOKEN') ?: ($_SERVER['AWS_SESSION_TOKEN'] ?? '');

    if ($bucket !== '' && ($key === '' || $secret === '')) {
        $imds = dreamhome_imds_credentials();
        if (!empty($imds)) {
            $key    = $imds['key'];
            $secret = $imds['secret'];
            $token  = $imds['token'];
        }
    }

    return [
        'enabled' => ($bucket !== '' && $key !== '' && $secret !== ''),
        'bucket'  => $bucket,
        'region'  => $region,
        'key'     => $key,
        'secret'  => $secret,
        'token'   => $token,
    ];
}

function dreamhome_mime_from_ext(string $ext): string
{
    return match (strtolower($ext)) {
        'jpg', 'jpeg', 'jfif' => 'image/jpeg',
        'png'                 => 'image/png',
        'webp'                => 'image/webp',
        default               => 'application/octet-stream',
    };
}

function dreamhome_upload_to_s3(string $localFilePath, string $objectKey, string $contentType, array $cfg): array
{
    if (!is_file($localFilePath)) {
        return ['ok' => false, 'error' => 'Temp file missing'];
    }

    $body = file_get_contents($localFilePath);
    if ($body === false) {
        return ['ok' => false, 'error' => 'Failed reading temp file'];
    }

    $bucket = $cfg['bucket'];
    $region = $cfg['region'];
    $host   = "{$bucket}.s3.{$region}.amazonaws.com";

    $encodedKey   = implode('/', array_map('rawurlencode', explode('/', ltrim($objectKey, '/'))));
    $canonicalUri = '/' . $encodedKey;

    $amzDate     = gmdate('Ymd\THis\Z');
    $dateStamp   = gmdate('Ymd');
    $payloadHash = hash('sha256', $body);

    $headers = [
        'host'                 => $host,
        'x-amz-content-sha256' => $payloadHash,
        'x-amz-date'           => $amzDate,
    ];
    if ($cfg['token'] !== '') {
        $headers['x-amz-security-token'] = $cfg['token'];
    }
    ksort($headers);

    $canonicalHeaders  = '';
    $signedHeaderNames = [];
    foreach ($headers as $k => $v) {
        $canonicalHeaders .= $k . ':' . trim($v) . "\n";
        $signedHeaderNames[] = $k;
    }
    $signedHeaders = implode(';', $signedHeaderNames);

    $canonicalRequest = implode("\n", [
        'PUT',
        $canonicalUri,
        '',
        $canonicalHeaders,
        $signedHeaders,
        $payloadHash,
    ]);

    $credentialScope = "{$dateStamp}/{$region}/s3/aws4_request";
    $stringToSign    = implode("\n", [
        'AWS4-HMAC-SHA256',
        $amzDate,
        $credentialScope,
        hash('sha256', $canonicalRequest),
    ]);

    $kDate     = hash_hmac('sha256', $dateStamp, 'AWS4' . $cfg['secret'], true);
    $kRegion   = hash_hmac('sha256', $region, $kDate, true);
    $kService  = hash_hmac('sha256', 's3', $kRegion, true);
    $kSigning  = hash_hmac('sha256', 'aws4_request', $kService, true);
    $signature = hash_hmac('sha256', $stringToSign, $kSigning);

    $authHeader = "AWS4-HMAC-SHA256 Credential={$cfg['key']}/{$credentialScope}, SignedHeaders={$signedHeaders}, Signature={$signature}";

    $curlHeaders = [
        "Host: {$host}",
        "x-amz-date: {$amzDate}",
        "x-amz-content-sha256: {$payloadHash}",
        "Content-Type: {$contentType}",
        "Authorization: {$authHeader}",
    ];
    if ($cfg['token'] !== '') {
        $curlHeaders[] = "x-amz-security-token: {$cfg['token']}";
    }

    $ch = curl_init("https://{$host}{$canonicalUri}");
    curl_setopt_array($ch, [
        CURLOPT_CUSTOMREQUEST  => 'PUT',
        CURLOPT_POSTFIELDS     => $body,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER     => $curlHeaders,
        CURLOPT_TIMEOUT        => 30,
    ]);

    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlErr  = curl_error($ch);

    if ($curlErr !== '') {
        return ['ok' => false, 'error' => 'cURL error: ' . $curlErr];
    }
    if ($httpCode < 200 || $httpCode >= 300) {
        return ['ok' => false, 'error' => "S3 HTTP {$httpCode}: " . strip_tags((string)$response)];
    }

    return ['ok' => true, 'key' => $objectKey];
}

function dreamhome_get_from_s3(string $objectKey, array $cfg): array
{
    $bucket = $cfg['bucket'];
    $region = $cfg['region'];
    $host   = "{$bucket}.s3.{$region}.amazonaws.com";

    $encodedKey   = implode('/', array_map('rawurlencode', explode('/', ltrim($objectKey, '/'))));
    $canonicalUri = '/' . $encodedKey;

    $amzDate     = gmdate('Ymd\THis\Z');
    $dateStamp   = gmdate('Ymd');
    $payloadHash = hash('sha256', '');

    $headers = [
        'host'                 => $host,
        'x-amz-content-sha256' => $payloadHash,
        'x-amz-date'           => $amzDate,
    ];
    if ($cfg['token'] !== '') {
        $headers['x-amz-security-token'] = $cfg['token'];
    }
    ksort($headers);

    $canonicalHeaders  = '';
    $signedHeaderNames = [];
    foreach ($headers as $k => $v) {
        $canonicalHeaders .= $k . ':' . trim($v) . "\n";
        $signedHeaderNames[] = $k;
    }
    $signedHeaders = implode(';', $signedHeaderNames);

    $canonicalRequest = implode("\n", [
        'GET',
        $canonicalUri,
        '',
        $canonicalHeaders,
        $signedHeaders,
        $payloadHash,
    ]);

    $credentialScope = "{$dateStamp}/{$region}/s3/aws4_request";
    $stringToSign    = implode("\n", [
        'AWS4-HMAC-SHA256',
        $amzDate,
        $credentialScope,
        hash('sha256', $canonicalRequest),
    ]);

    $kDate     = hash_hmac('sha256', $dateStamp, 'AWS4' . $cfg['secret'], true);
    $kRegion   = hash_hmac('sha256', $region, $kDate, true);
    $kService  = hash_hmac('sha256', 's3', $kRegion, true);
    $kSigning  = hash_hmac('sha256', 'aws4_request', $kService, true);
    $signature = hash_hmac('sha256', $stringToSign, $kSigning);

    $authHeader = "AWS4-HMAC-SHA256 Credential={$cfg['key']}/{$credentialScope}, SignedHeaders={$signedHeaders}, Signature={$signature}";

    $curlHeaders = [
        "Host: {$host}",
        "x-amz-date: {$amzDate}",
        "x-amz-content-sha256: {$payloadHash}",
        "Authorization: {$authHeader}",
    ];
    if ($cfg['token'] !== '') {
        $curlHeaders[] = "x-amz-security-token: {$cfg['token']}";
    }

    $ch = curl_init("https://{$host}{$canonicalUri}");
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER     => $curlHeaders,
        CURLOPT_TIMEOUT        => 30,
    ]);

    $body     = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlErr  = curl_error($ch);

    if ($curlErr !== '') {
        return ['ok' => false, 'error' => 'cURL error: ' . $curlErr];
    }
    if ($httpCode < 200 || $httpCode >= 300) {
        return ['ok' => false, 'error' => "S3 HTTP {$httpCode}"];
    }

    $ext = strtolower(pathinfo($objectKey, PATHINFO_EXTENSION));
    return [
        'ok'           => true,
        'body'         => $body,
        'content_type' => dreamhome_mime_from_ext($ext),
    ];
}