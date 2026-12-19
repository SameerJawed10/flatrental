<?php
include 'db_connect.php';

// JSON Response Header
header('Content-Type: application/json');

// Input Data Read
$data = json_decode(file_get_contents("php://input"), true);

if(isset($data['id']) && isset($data['status'])) {
    
    $id = $data['id'];
    $status = $data['status'];
    $tenant_email = isset($data['tenant_email']) ? $data['tenant_email'] : '';

    // 1. Status Update Query
    $sql = "UPDATE requests SET status='$status' WHERE id='$id'";
    
    if($conn->query($sql)) {
        
        // 2. Notification for Tenant
        if(!empty($tenant_email)) {
            $msg = "";
            if($status == 'Approved') {
                $msg = "Good News! Your request was Approved. Go to 'My Applications' to Pay & Book.";
            } else {
                $msg = "Update: Your rental request was Declined by the owner.";
            }
            
            $safe_msg = $conn->real_escape_string($msg);
            $conn->query("INSERT INTO notifications (user_email, message, type) VALUES ('$tenant_email', '$safe_msg', '$status')");
        }

        echo json_encode(["status" => "success", "message" => "Request Updated"]);
    } else {
        echo json_encode(["status" => "error", "message" => "DB Error: " . $conn->error]);
    }
} else {
    echo json_encode(["status" => "error", "message" => "Invalid Data"]);
}

$conn->close();
?>