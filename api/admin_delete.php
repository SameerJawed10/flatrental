<?php
include 'db_connect.php';

$data = json_decode(file_get_contents("php://input"));

$id = $data->id;
$type = $data->type; // 'user' or 'property'

if($type == 'user') {
    // Optional: Delete user's properties first to maintain DB integrity
    $conn->query("DELETE FROM properties WHERE owner_email = (SELECT email FROM users WHERE id=$id)");
    $sql = "DELETE FROM users WHERE id=$id";
} else {
    $sql = "DELETE FROM properties WHERE id=$id";
}

if ($conn->query($sql) === TRUE) {
    echo json_encode(["status" => "success", "message" => "Item Deleted"]);
} else {
    echo json_encode(["status" => "error", "message" => "Error deleting record: " . $conn->error]);
}

$conn->close();
?>