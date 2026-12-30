<?php
include 'db_connect.php';

header('Content-Type: application/json');

$email = trim((string)($_GET['email'] ?? ''));
if ($email === '') {
    echo json_encode(["unread_count" => 0, "notifications" => []]);
    $conn->close();
    exit;
}

$stmt = $conn->prepare(
    "SELECT * FROM notifications WHERE user_email = ? ORDER BY created_at DESC LIMIT 10"
);
$stmt->bind_param("s", $email);
$stmt->execute();
$result = $stmt->get_result();

$data = [];
if ($result) {
    while ($row = $result->fetch_assoc()) {
        $data[] = $row;
    }
}
$stmt->close();

echo json_encode([
    "unread_count"  => count($data),
    "notifications" => $data
]);
$conn->close();
?>