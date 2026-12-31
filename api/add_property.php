<?php
include 'db_connect.php';
include 's3_helper.php';

header('Content-Type: application/json');

$id          = $_POST['id'] ?? '';
$ownerEmail  = $_POST['ownerEmail'] ?? '';
$title       = $_POST['title'] ?? '';
$price       = $_POST['price'] ?? '';
$city        = $_POST['city'] ?? '';
$address     = $_POST['address'] ?? '';
$description = $_POST['description'] ?? '';
$beds        = $_POST['beds'] ?? 0;
$baths       = $_POST['baths'] ?? 0;
$amenities   = $_POST['amenities'] ?? '';

$imagePaths   = '';
$hasNewUpload = false;
$s3Cfg        = dreamhome_s3_config();

if (isset($_FILES['images']) && is_array($_FILES['images']['name'])) {
    $uploadedFiles = [];
    $totalFiles    = count($_FILES['images']['name']);
    $allowedExt    = ['jpg', 'jpeg', 'png', 'webp', 'jfif'];

    for ($i = 0; $i < $totalFiles; $i++) {
        if (($_FILES['images']['error'][$i] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
            continue;
        }

        $fileName = $_FILES['images']['name'][$i];
        $tmpName  = $_FILES['images']['tmp_name'][$i];
        $fileSize = $_FILES['images']['size'][$i] ?? 0;
        $ext      = strtolower(pathinfo($fileName, PATHINFO_EXTENSION));

        if (!in_array($ext, $allowedExt, true)) {
            echo json_encode(["status" => "error", "message" => "Unsupported image format: ."]);
            exit;
        }
        if ($fileSize > 15 * 1024 * 1024) {
            echo json_encode(["status" => "error", "message" => "Image exceeds 15MB limit."]);
            exit;
        }

        $safeBase    = preg_replace('/[^A-Za-z0-9._-]/', '_', basename($fileName));
        $newFileName = time() . '_' . $i . '_' . $safeBase;

        if ($s3Cfg['enabled']) {
            $s3Key = 'properties/' . $newFileName;
            $res   = dreamhome_upload_to_s3($tmpName, $s3Key, dreamhome_mime_from_ext($ext), $s3Cfg);
            if ($res['ok']) {
                $uploadedFiles[] = 's3://' . $s3Cfg['bucket'] . '/' . $s3Key;
                $hasNewUpload    = true;
            }
        } else {
            $target = '../uploads/' . $newFileName;
            if (move_uploaded_file($tmpName, $target)) {
                $uploadedFiles[] = 'uploads/' . $newFileName;
                $hasNewUpload    = true;
            }
        }
    }

    if ($hasNewUpload) {
        $imagePaths = implode(',', $uploadedFiles);
    }
}

if (!$hasNewUpload && isset($_POST['existing_image'])) {
    $imagePaths = $_POST['existing_image'];
}

if ($id === '') {
    $status = 'Available';
    $stmt = $conn->prepare(
        "INSERT INTO properties (owner_email, title, price, city, address, description, beds, baths, amenities, img_path, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    );
    $stmt->bind_param(
        'ssdsssiiiss',
        $ownerEmail,
        $title,
        $price,
        $city,
        $address,
        $description,
        $beds,
        $baths,
        $amenities,
        $imagePaths,
        $status
    );
} else {
    $stmt = $conn->prepare(
        "UPDATE properties
         SET title = ?, price = ?, city = ?, address = ?, description = ?,
             beds = ?, baths = ?, amenities = ?, img_path = ?
         WHERE id = ? AND owner_email = ?"
    );
    $stmt->bind_param(
        'sdsssiiisis',
        $title,
        $price,
        $city,
        $address,
        $description,
        $beds,
        $baths,
        $amenities,
        $imagePaths,
        $id,
        $ownerEmail
    );
}

if ($stmt && $stmt->execute()) {
    echo json_encode(['status' => 'success', 'message' => 'Property Saved']);
} else {
    echo json_encode(['status' => 'error', 'message' => 'DB Error: ' . ($stmt ? $stmt->error : $conn->error)]);
}

if ($stmt) {
    $stmt->close();
}
$conn->close();
?>