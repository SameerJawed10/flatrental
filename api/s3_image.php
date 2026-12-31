<?php
include 's3_helper.php';

$key = $_GET['key'] ?? '';
$key = ltrim(rawurldecode((string)$key), '/');

if (strpos($key, 's3://') === 0) {
    $withoutScheme = substr($key, 5);
    $slashPos      = strpos($withoutScheme, '/');
    $key           = ($slashPos !== false) ? ltrim(substr($withoutScheme, $slashPos + 1), '/') : '';
}

$allowedPrefix = (strpos($key, 'properties/') === 0 || strpos($key, 'avatars/') === 0);

if ($key === '' || !$allowedPrefix || strpos($key, '..') !== false) {
    http_response_code(400);
    exit('Invalid key');
}

$cfg = dreamhome_s3_config();
if (!$cfg['enabled']) {
    http_response_code(500);
    exit('S3 not configured');
}

$res = dreamhome_get_from_s3($key, $cfg);
if (!$res['ok']) {
    http_response_code(404);
    exit($res['error']);
}

header('Content-Type: ' . $res['content_type']);
header('Cache-Control: public, max-age=300');
echo $res['body'];