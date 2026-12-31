<?php
include 'db_connect.php';
include 's3_helper.php';

header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(["status" => "error", "message" => "Invalid Request"]);
    $conn->close();
    exit;
}

$email = trim((string)($_POST['email'] ?? ''));
$name  = trim((string)($_POST['name'] ?? ''));
$phone = trim((string)($_POST['phone'] ?? ''));
$cnic  = trim((string)($_POST['cnic'] ?? ''));

if ($email === '') {
    echo json_encode(["status" => "error", "message" => "Email is required"]);
    $conn->close();
    exit;
}

// 1. Basic Update Query
$stmt = $conn->prepare("UPDATE users SET name = ?, phone = ?, cnic = ? WHERE email = ?");
$stmt->bind_param("ssss", $name, $phone, $cnic, $email);
$stmt->execute();
$stmt->close();

// 2. Password Update (if provided)
if (!empty($_POST['password'])) {
    $pass = (string)$_POST['password'];
    $pStmt = $conn->prepare("UPDATE users SET password = ? WHERE email = ?");
    $pStmt->bind_param("ss", $pass, $email);
    $pStmt->execute();
    $pStmt->close();
}

// 3. Avatar Image Update (S3 first, local fallback)
if (isset($_FILES['avatar']) && ($_FILES['avatar']['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_OK && ($_FILES['avatar']['size'] ?? 0) > 0) {
    $tmpName    = $_FILES['avatar']['tmp_name'];
    $origName   = basename((string)$_FILES['avatar']['name']);
    $ext        = strtolower(pathinfo($origName, PATHINFO_EXTENSION));
    $allowedExt = ['jpg', 'jpeg', 'png', 'webp', 'jfif'];

    if (!in_array($ext, $allowedExt, true)) {
        echo json_encode(["status" => "error", "message" => "Unsupported image format"]);
        $conn->close();
        exit;
    }

    $safeBase  = preg_replace('/[^A-Za-z0-9._-]/', '_', $origName);
    $fileName  = time() . '_' . $safeBase;
    $s3Cfg     = dreamhome_s3_config();
    $dbPath    = '';
    $publicUrl = '';

    if ($s3Cfg['enabled']) {
        $s3Key = 'avatars/' . $fileName;
        $res   = dreamhome_upload_to_s3($tmpName, $s3Key, dreamhome_mime_from_ext($ext), $s3Cfg);
        if (!$res['ok']) {
            echo json_encode(["status" => "error", "message" => "S3 Upload Failed: " . $res['error']]);
            $conn->close();
            exit;
        }
        $dbPath    = $s3Key;
        $publicUrl = 'api/s3_image.php?key=' . rawurlencode($s3Key);
    } else {
        $targetDir = '../uploads/';
        if (!is_dir($targetDir)) {
            mkdir($targetDir, 0775, true);
        }
        $targetFile = $targetDir . $fileName;
        if (!move_uploaded_file($tmpName, $targetFile)) {
            echo json_encode(["status" => "error", "message" => "Failed to save avatar"]);
            $conn->close();
            exit;
        }
        $dbPath    = 'uploads/' . $fileName;
        $publicUrl = $dbPath;
    }

    $aStmt = $conn->prepare("UPDATE users SET avatar = ? WHERE email = ?");
    $aStmt->bind_param("ss", $dbPath, $email);
    $aStmt->execute();
    $aStmt->close();

    echo json_encode([
        "status"     => "success",
        "message"    => "Profile & Image Updated",
        "new_avatar" => $publicUrl,
        "avatar_key" => $dbPath
    ]);
    $conn->close();
    exit;
}

echo json_encode(["status" => "success", "message" => "Profile Updated Successfully"]);
$conn->close();
?>