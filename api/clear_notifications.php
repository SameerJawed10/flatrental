<?php
include 'db_connect.php';

header('Content-Type: application/json');

$data  = json_decode(file_get_contents("php://input"), true);
$email = trim((string)($data['email'] ?? ''));

if ($email === '') {
    echo json_encode(["status" => "error", "message" => "No Email Provided"]);
    $conn->close();
    exit;
}

$stmt = $conn->prepare("DELETE FROM notifications WHERE user_email = ?");
$stmt->bind_param("s", $email);

if ($stmt->execute()) {
    echo json_encode([
        "status"       => "success",
        "unread_count" => 0,
        "deleted_rows" => $stmt->affected_rows
    ]);
} else {
    echo json_encode(["status" => "error", "message" => $stmt->error]);
}

$stmt->close();
$conn->close();
?>