<?php
include 'db_connect.php';
$email = $_GET['email'];
$sql = "SELECT * FROM notifications WHERE user_email = '$email' ORDER BY created_at DESC LIMIT 10";
$result = $conn->query($sql);
$data = [];
while($row = $result->fetch_assoc()) { $data[] = $row; }
echo json_encode($data);
?>