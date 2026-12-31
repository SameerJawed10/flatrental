<?php
include 's3_helper.php';
header('Content-Type: application/json');
$cfg = dreamhome_s3_config();
echo json_encode([
    'enabled' => $cfg['enabled'],
    'bucket'  => $cfg['bucket'],
    'region'  => $cfg['region'],
    'has_key' => $cfg['key'] !== '',
    'has_tok' => $cfg['token'] !== '',
    'curl'    => function_exists('curl_init'),
]); 