<?php
// api/reset_password.php

error_reporting(E_ALL);
ini_set('display_errors', 1);

include 'db_connect.php';
header('Content-Type: application/json');

$input = file_get_contents("php://input");
$data = json_decode($input, true);

if(isset($data['email']) && isset($data['phone']) && isset($data['new_password'])) {
    
    $email = $conn->real_escape_string($data['email']);
    $phone = $conn->real_escape_string($data['phone']);
    $new_pass = $conn->real_escape_string($data['new_password']);

    // 1. Verify User Identity (Email + Phone match)
    $check = $conn->query("SELECT id FROM users WHERE email = '$email' AND phone = '$phone'");

    if($check->num_rows > 0) {
        // User Verified! Update Password
        $sql = "UPDATE users SET password = '$new_pass' WHERE email = '$email'";
        
        if($conn->query($sql) === TRUE) {
            echo json_encode(["status" => "success", "message" => "Password updated successfully! Redirecting..."]);
        } else {
            echo json_encode(["status" => "error", "message" => "Database Error: " . $conn->error]);
        }
    } else {
        // Verification Failed
        echo json_encode(["status" => "error", "message" => "Incorrect Email or Phone Number."]);
    }

} else {
    echo json_encode(["status" => "error", "message" => "All fields are required."]);
}

$conn->close();
?>