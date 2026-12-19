<?php
include 'db_connect.php';

// JSON Header
header('Content-Type: application/json');

$response = array();

// 1. Text Data Uthao
$id = $_POST['id'];
$ownerEmail = $_POST['ownerEmail'];
$title = $_POST['title'];
$price = $_POST['price'];
$city = $_POST['city'];
$address = $_POST['address'];
$description = $_POST['description'];
$beds = $_POST['beds'];
$baths = $_POST['baths'];
$amenities = $_POST['amenities'];

// 2. Image Logic (Multiple)
$imagePaths = ""; // Database ma save karne k liye string

// A. Agar New Files hain
if(isset($_FILES['images']) && count($_FILES['images']['name']) > 0) {
    $uploadedFiles = [];
    $totalFiles = count($_FILES['images']['name']);
    
    for($i = 0; $i < $totalFiles; $i++) {
        $fileName = $_FILES['images']['name'][$i];
        $tmpName = $_FILES['images']['tmp_name'][$i];
        
        // Unique Name
        $newFileName = time() . "_" . $i . "_" . basename($fileName);
        $target = "../uploads/" . $newFileName;
        
        // Upload
        if(move_uploaded_file($tmpName, $target)) {
            $uploadedFiles[] = "uploads/" . $newFileName;
        }
    }
    // Array ko string bana lo: "uploads/1.jpg,uploads/2.jpg"
    $imagePaths = implode(",", $uploadedFiles);

} else {
    // B. Agar koi new file nahi, tou purani use karo
    if(isset($_POST['existing_image'])) {
        $imagePaths = $_POST['existing_image'];
    }
}

// 3. Database Query
if(empty($id)) {
    // INSERT
    $sql = "INSERT INTO properties (owner_email, title, price, city, address, description, beds, baths, amenities, img_path, status)
            VALUES ('$ownerEmail', '$title', '$price', '$city', '$address', '$description', '$beds', '$baths', '$amenities', '$imagePaths', 'Available')";
} else {
    // UPDATE
    $sql = "UPDATE properties SET 
            title='$title', price='$price', city='$city', address='$address', description='$description', 
            beds='$beds', baths='$baths', amenities='$amenities', img_path='$imagePaths'
            WHERE id='$id' AND owner_email='$ownerEmail'";
}

if($conn->query($sql)) {
    echo json_encode(["status" => "success", "message" => "Property Saved"]);
} else {
    echo json_encode(["status" => "error", "message" => "DB Error: " . $conn->error]);
}

$conn->close();
?>