<?php
include 'db_connect.php';
if (file_exists(__DIR__ . '/s3_helper.php')) {
    require_once __DIR__ . '/s3_helper.php';
}

header('Content-Type: application/json');

function dreamhome_avatar_url(?string $raw): string {
    $raw = trim((string)$raw);
    if ($raw === '') {
        return '';
    }
    if (preg_match('#^https?://#i', $raw) || strpos($raw, 'api/s3_image.php') === 0) {
        return $raw;
    }
    if (strpos($raw, 's3://') === 0) {
        $rest = substr($raw, 5);
        $parts = explode('/', $rest, 2);
        $key = $parts[1] ?? $rest;
        return 'api/s3_image.php?key=' . rawurlencode(ltrim($key, '/'));
    }
    $clean = ltrim(preg_replace('#^(\./|api/)#', '', $raw), '/');
    if (strpos($clean, 'avatars/') === 0 || strpos($clean, 'properties/') === 0) {
        return 'api/s3_image.php?key=' . rawurlencode($clean);
    }
    return $clean;
}

if (isset($_GET['email'])) {
    $email = trim((string)$_GET['email']);
    $stmt = $conn->prepare("SELECT name, email, phone, cnic, avatar, role FROM users WHERE email = ? LIMIT 1");
    $stmt->bind_param("s", $email);
    $stmt->execute();
    $res = $stmt->get_result();

    if ($res && $res->num_rows > 0) {
        $user = $res->fetch_assoc();
        $user['avatar'] = dreamhome_avatar_url($user['avatar'] ?? '');
        echo json_encode(["status" => "success", "user" => $user]);
    } else {
        echo json_encode(["status" => "error", "message" => "User database mein nahi mila"]);
    }
    $stmt->close();
} else {
    echo json_encode(["status" => "error", "message" => "Email provide nahi ki gayi"]);
}

$conn->close();
