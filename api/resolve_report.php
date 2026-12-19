<?php
// api/resolve_report.php
include 'db_connect.php';
header('Content-Type: application/json');

$data = json_decode(file_get_contents("php://input"), true);

if(isset($data['id'])) {
    $id = $conn->real_escape_string($data['id']);
    
    // Status ko 'Resolved' update karein
    $sql = "UPDATE reviews SET status='Resolved' WHERE id='$id'";

    if($conn->query($sql)) {
        echo json_encode(["status" => "success", "message" => "Report resolved"]);
    } else {
        echo json_encode(["status" => "error", "message" => "DB Error"]);
    }
} else {
    echo json_encode(["status" => "error", "message" => "ID missing"]);
}
$conn->close();
?>