<?php
// api/get_requests.php

// 1. Error Reporting ON (Taaki ghalti chup na jaye)
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

// 2. Database Connection Check
if (!file_exists('db_connect.php')) {
    die(json_encode(["error" => "File 'db_connect.php' missing hai!"]));
}
include 'db_connect.php';
header('Content-Type: application/json');

if ($conn->connect_error) {
    die(json_encode(["error" => "Database Connection Failed: " . $conn->connect_error]));
}

$owner_email = isset($_GET['owner_email']) ? $_GET['owner_email'] : '';

// 3. Query Logic
// Note: Hum u.phone mangwa rahe hain kyunki aapne kaha column majood hai
$sql = "SELECT r.id, r.status, r.tenant_email, r.created_at,
               p.title as property_title, 
               u.name as tenant_name, u.phone as tenant_phone
        FROM requests r
        LEFT JOIN properties p ON r.property_id = p.id
        LEFT JOIN users u ON r.tenant_email = u.email
        WHERE r.owner_email = '$owner_email'
        ORDER BY r.created_at DESC";

$result = $conn->query($sql);

// 4. Error Catching
if (!$result) {
    // Agar SQL mein masla hua tou ye error print karega
    echo json_encode(["error" => "SQL Syntax Error: " . $conn->error]);
    exit();
}

$data = [];
while($row = $result->fetch_assoc()) {
    // Null values handle karein
    if(empty($row['property_title'])) $row['property_title'] = "Unknown Property";
    if(empty($row['tenant_name'])) $row['tenant_name'] = "Unknown Tenant";
    if(empty($row['tenant_phone'])) $row['tenant_phone'] = "No Phone";

    $data[] = $row;
}

echo json_encode($data);
$conn->close();
?>