<?php
include 'db_connect.php';
header('Content-Type: application/json');

$input = json_decode(file_get_contents('php://input'), true);
if (!is_array($input)) {
    $input = $_POST;
}

$user_email  = trim($input['user_email'] ?? '');
$property_id = (int)($input['property_id'] ?? 0);

if ($user_email === '' || $property_id <= 0) {
    echo json_encode(['status' => 'error', 'message' => 'Missing user_email or property_id']);
    exit;
}

$email_esc = $conn->real_escape_string($user_email);

$check = $conn->query("SELECT id FROM favorites WHERE user_email = '$email_esc' AND property_id = $property_id LIMIT 1");
if ($check && $check->num_rows > 0) {
    $conn->query("DELETE FROM favorites WHERE user_email = '$email_esc' AND property_id = $property_id");
    $is_favorited = false;
} else {
    $conn->query("INSERT IGNORE INTO favorites (user_email, property_id) VALUES ('$email_esc', $property_id)");
    $is_favorited = true;
}

echo json_encode([
    'status'       => 'success',
    'property_id'  => $property_id,
    'is_favorited' => $is_favorited ? 1 : 0
]);
$conn->close();
?>
