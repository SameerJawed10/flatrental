<?php
include 'db_connect.php';

// Frontend se data receive karo
$data = json_decode(file_get_contents("php://input"));

$tenant_email = $data->tenant_email;
$property_id = $data->property_id;

// SQL to update status
// Hum uss request ko update karenge jo "Approved" thi aur ab "Paid" honi chahiye
$sql = "UPDATE requests 
        SET status = 'Paid' 
        WHERE tenant_email = '$tenant_email' 
        AND property_id = '$property_id' 
        AND status = 'Approved'";

if ($conn->query($sql) === TRUE) {
    // Check karein ki waqayi koi row update hui ya nahi
    if ($conn->affected_rows > 0) {
        
        // Optional: Property ka status bhi 'Occupied' kar dein
        $conn->query("UPDATE properties SET status = 'Occupied' WHERE id = '$property_id'");
        
        echo json_encode(["status" => "success", "message" => "Payment Recorded"]);
    } else {
        echo json_encode(["status" => "error", "message" => "No approved request found to pay for."]);
    }
} else {
    echo json_encode(["status" => "error", "message" => "Database Error: " . $conn->error]);
}

$conn->close();
?>