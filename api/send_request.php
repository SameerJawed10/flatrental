<?php
include 'db_connect.php';

// JSON Data Receive
$data = json_decode(file_get_contents("php://input"), true);

if(isset($data['property_id']) && isset($data['tenant_email'])) {
    
    $p_id = $data['property_id'];
    $t_email = $data['tenant_email'];
    $o_email = $data['owner_email'];
    // Property Title agar JS se na aye tou default text
    $p_title = isset($data['property_title']) ? $data['property_title'] : "Property #".$p_id; 

    // 1. Check Duplicate Request
    $check = $conn->query("SELECT * FROM requests WHERE property_id='$p_id' AND tenant_email='$t_email'");
    
    if($check->num_rows > 0){
        echo json_encode(["status" => "error", "message" => "Request already sent!"]);
    } else {
        // 2. Insert Request
        $sql = "INSERT INTO requests (property_id, tenant_email, owner_email, status) 
                VALUES ('$p_id', '$t_email', '$o_email', 'Pending')";
        
        if($conn->query($sql)){
            
            // 3. Insert Notification for Owner (Zaroori Hai)
            $msg = "New Request: Tenant ($t_email) wants to rent $p_title";
            // Escape string taaki error na aye
            $safe_msg = $conn->real_escape_string($msg);
            
            $notif_sql = "INSERT INTO notifications (user_email, message, type) VALUES ('$o_email', '$safe_msg', 'info')";
            $conn->query($notif_sql);

            echo json_encode(["status" => "success", "message" => "Request Sent & Owner Notified"]);
        } else {
            echo json_encode(["status" => "error", "message" => "DB Error: " . $conn->error]);
        }
    }
} else {
    echo json_encode(["status" => "error", "message" => "Invalid Data"]);
}
$conn->close();
?>