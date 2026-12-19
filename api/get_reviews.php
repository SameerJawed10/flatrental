<?php
include 'db_connect.php';
$owner_email = $_GET['owner_email'];

// Reviews ke sath Property Title bhi layen
$sql = "SELECT r.*, p.title as property_title 
        FROM reviews r 
        LEFT JOIN properties p ON r.property_id = p.id 
        WHERE r.owner_email = '$owner_email' ORDER BY r.created_at DESC";

$result = $conn->query($sql);

$data = [];
while($row = $result->fetch_assoc()) { $data[] = $row; }
echo json_encode($data);
$conn->close();
?>