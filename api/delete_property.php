<?php
include 'db_connect.php';
$data = json_decode(file_get_contents("php://input"), true);

if(isset($data['id'])) {
    $id = $data['id'];
    // Property delete karein
    $sql = "DELETE FROM properties WHERE id='$id'";
    if($conn->query($sql)) {
        // Is property ki requests bhi delete karni chahiye
        $conn->query("DELETE FROM requests WHERE property_id='$id'");
        echo json_encode(["status" => "success"]);
    } else {
        echo json_encode(["status" => "error", "message" => $conn->error]);
    }
}
$conn->close();
?>