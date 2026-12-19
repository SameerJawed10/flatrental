<?php
include 'db_connect.php';

header('Content-Type: application/json');

if (isset($_GET['email'])) {
    $email = $_GET['email'];

    // Tenant ki requests aur Property ki details mangwa rahe hain
    $sql = "SELECT r.*, p.title as property_title, p.price, p.owner_email 
            FROM requests r
            JOIN properties p ON r.property_id = p.id
            WHERE r.tenant_email = '$email'
            ORDER BY r.created_at DESC";

    $result = $conn->query($sql);

    $data = [];
    if ($result) {
        while($row = $result->fetch_assoc()) {
            $data[] = $row;
        }
    }
    echo json_encode($data);
} else {
    echo json_encode([]);
}
$conn->close();
?>