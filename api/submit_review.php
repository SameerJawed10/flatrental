<?php
// api/submit_review.php

// 1. Errors dikhane ke liye
error_reporting(E_ALL);
ini_set('display_errors', 1);

// 2. Database connect karein
include 'db_connect.php';

// 3. Header set karein taaki browser ko pata chale ye JSON hai
header('Content-Type: application/json');

try {
    // 4. Input Data receive karein
    $input = file_get_contents("php://input");
    $data = json_decode($input, true);

    // Agar data khali hai
    if (!$data) {
        throw new Exception("No data received. Raw Input: " . $input);
    }

    // 5. Variables set karein
    $prop_id = isset($data['property_id']) ? $conn->real_escape_string($data['property_id']) : null;
    $tenant_email = isset($data['tenant_email']) ? $conn->real_escape_string($data['tenant_email']) : null;
    $owner_email = isset($data['owner_email']) ? $conn->real_escape_string($data['owner_email']) : null;
    $comment = isset($data['comment']) ? $conn->real_escape_string($data['comment']) : '';
    $type = isset($data['type']) ? $conn->real_escape_string($data['type']) : 'Review';

    // Validation
    if (!$prop_id || !$tenant_email || !$owner_email) {
        throw new Exception("Missing required fields (Property ID, Tenant Email, or Owner Email).");
    }

    // 6. SQL Query (Columns check karke)
    $sql = "INSERT INTO reviews (property_id, tenant_email, owner_email, comment, type, status, created_at) 
            VALUES ('$prop_id', '$tenant_email', '$owner_email', '$comment', '$type', 'Pending', NOW())";

    if ($conn->query($sql) === TRUE) {
        
        // --- 1. Notification for OWNER (Existing Code - No Changes) ---
        $notif_msg = ($type === 'Report') 
            ? "<b>URGENT:<b> A tenant reported an issue for property ID #$prop_id." 
            : "New Review received from a tenant for property ID #$prop_id.";
        
        $conn->query("INSERT INTO notifications (user_email, message, created_at) VALUES ('$owner_email', '$notif_msg', NOW())");


        // --- 2. Notification for ADMIN (NEW ADDITION) ---
        // Determine Title and Type based on Review or Report
        $admin_title = ($type === 'Report') ? "New Complaint Received" : "New Property Review";
        $admin_type  = ($type === 'Report') ? "alert" : "success"; // Alert = Red Icon, Success = Green/Blue
        $admin_msg   = "Tenant ($tenant_email) submitted a $type for Property ID #$prop_id.";

        // Admin panel wali notification insert query
        $conn->query("INSERT INTO notifications (title, message, type) VALUES ('$admin_title', '$admin_msg', '$admin_type')");


        echo json_encode(["status" => "success", "message" => "$type submitted successfully!"]);
    } else {
        throw new Exception("Database Error: " . $conn->error);
    }

} catch (Exception $e) {
    // Agar koi bhi error aye to usay JSON bana kar bhejein
    echo json_encode(["status" => "error", "message" => $e->getMessage()]);
}

$conn->close();
?>