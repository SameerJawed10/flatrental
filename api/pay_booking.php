<?php
include 'db_connect.php';
$data = json_decode(file_get_contents("php://input"), true);

$req_id = $data['req_id'];
$prop_id = $data['property_id'];
$amount = $data['amount'];
$owner_email = $data['owner_email'];
$tenant_email = $data['tenant_email'];
$tenant_name = $data['tenant_name'];
$title = $data['property_title'];

// 1. Payment Record
$conn->query("INSERT INTO payments (tenant_name, owner_email, property_title, amount) VALUES ('$tenant_name', '$owner_email', '$title', '$amount')");

// 2. Property Status -> Occupied
$conn->query("UPDATE properties SET status='Occupied' WHERE id='$prop_id'");

// 3. Request Status -> Booked
$conn->query("UPDATE requests SET status='Booked' WHERE id='$req_id'");

// 4. Notify Owner
$msg = "Payment Received! $tenant_name has booked $title.";
$conn->query("INSERT INTO notifications (user_email, message, type) VALUES ('$owner_email', '$msg', 'success')");

echo json_encode(["status" => "success"]);
$conn->close();
?>