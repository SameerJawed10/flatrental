<?php
include 'db_connect.php';

header('Content-Type: application/json');

$data = json_decode(file_get_contents("php://input"), true);

if(isset($data['email'])) {
    $email = $data['email'];
    
    // Delete Query
    $sql = "DELETE FROM notifications WHERE user_email='$email'";
    
    if($conn->query($sql)) {
        echo json_encode(["status" => "success"]);
    } else {
        echo json_encode(["status" => "error", "message" => $conn->error]);
    }
} else {
    echo json_encode(["status" => "error", "message" => "No Email Provided"]);
}

$conn->close();
?>