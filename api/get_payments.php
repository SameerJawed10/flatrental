<?php
include 'db_connect.php';
$owner_email = $_GET['owner_email'];

$sql = "SELECT * FROM payments WHERE owner_email = '$owner_email' ORDER BY date DESC";
$result = $conn->query($sql);

$data = [];
while($row = $result->fetch_assoc()) { $data[] = $row; }
echo json_encode($data);
$conn->close();
?>