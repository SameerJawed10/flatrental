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
$amenities   = trim((string)($_POST['amenities'] ?? ''));
if ($amenities === '0') {
    $amenities = '';
}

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

}

$maxImages = 10;
$existingRaw = trim((string)($_POST['existing_image'] ?? ''));
$existingPresent = isset($_POST['existing_image_present']) && $_POST['existing_image_present'] === '1';

$existingList = [];
if ($existingRaw !== '' && $existingRaw !== '0') {
    $existingList = array_values(array_filter(
        array_map('trim', explode(',', $existingRaw)),
        fn($v) => $v !== '' && $v !== '0'
    ));
} elseif (!$existingPresent && $id !== '') {
    $imgStmt = $conn->prepare("SELECT img_path FROM properties WHERE id = ? AND owner_email = ? LIMIT 1");
    $idTmp = (int)$id;
    $imgStmt->bind_param('is', $idTmp, $ownerEmail);
    if ($imgStmt->execute()) {
        $imgStmt->bind_result($dbImg);
        if ($imgStmt->fetch() && !empty($dbImg) && $dbImg !== '0') {
            $existingList = array_values(array_filter(
                array_map('trim', explode(',', $dbImg)),
                fn($v) => $v !== '' && $v !== '0'
            ));
        }
    }
    $imgStmt->close();
}

$uploadedList = $uploadedFiles ?? [];
$mergedImages = array_slice(array_values(array_unique(array_merge($existingList, $uploadedList))), 0, $maxImages);
$imagePaths   = implode(',', $mergedImages);

if ($id === '' && (trim($ownerEmail) === '' || trim($title) === '')) {
    http_response_code(400);
    echo json_encode(["status" => "error", "message" => "Owner email and title are required."]);
    exit;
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
    $idInt = (int)$id;
    $bedsInt = (int)$beds;
    $bathsInt = (int)$baths;
    $priceFloat = (float)$price;
    $stmt = $conn->prepare(
        "UPDATE properties
         SET title = ?, price = ?, city = ?, address = ?, description = ?,
             beds = ?, baths = ?, amenities = ?, img_path = ?
         WHERE id = ? AND owner_email = ?"
    );
    $stmt->bind_param(
        'sdsssiissis',
        $title,
        $priceFloat,
        $city,
        $address,
        $description,
        $bedsInt,
        $bathsInt,
        $amenities,
        $imagePaths,
        $idInt,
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