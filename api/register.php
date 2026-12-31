<?php
ini_set('display_errors', 0);
error_reporting(E_ALL);
header('Content-Type: application/json');

require_once __DIR__ . '/db_connect.php';

$raw  = file_get_contents('php://input');
$data = json_decode($raw, true);

if (!is_array($data)) {
    http_response_code(400);
    echo json_encode(['status' => 'error', 'message' => 'Invalid JSON payload']);
    exit;
}

$name     = trim((string)($data['name'] ?? ''));
$email    = strtolower(trim((string)($data['email'] ?? '')));
$password = (string)($data['password'] ?? '');
$phone    = trim((string)($data['phone'] ?? ''));
$cnic     = trim((string)($data['cnic'] ?? ''));
$role     = trim((string)($data['role'] ?? 'tenant'));

if ($name === '' || $email === '' || $password === '') {
    echo json_encode(['status' => 'error', 'message' => 'Name, email, and password are required.']);
    exit;
}

if (!in_array($role, ['tenant', 'owner', 'admin'], true)) {
    $role = 'tenant';
}

try {
    // 1. Duplicate email check (200 + status:error so frontend JSON never breaks)
    $stmt = $conn->prepare('SELECT id FROM users WHERE email = ? LIMIT 1');
    $stmt->bind_param('s', $email);
    $stmt->execute();
    $res = $stmt->get_result();
    if ($res && $res->num_rows > 0) {
        $stmt->close();
        echo json_encode(['status' => 'error', 'message' => 'This email is already registered.']);
        exit;
    }
    $stmt->close();

    // 2. Duplicate CNIC check
    if ($cnic !== '') {
        $stmt = $conn->prepare('SELECT id FROM users WHERE cnic = ? LIMIT 1');
        $stmt->bind_param('s', $cnic);
        $stmt->execute();
        $res = $stmt->get_result();
        if ($res && $res->num_rows > 0) {
            $stmt->close();
            echo json_encode(['status' => 'error', 'message' => 'This CNIC is already registered.']);
            exit;
        }
        $stmt->close();
    }

    // 3. Insert user
    $cnicParam = ($cnic === '') ? null : $cnic;
    $stmt = $conn->prepare(
        'INSERT INTO users (name, email, password, phone, cnic, role) VALUES (?, ?, ?, ?, ?, ?)'
    );
    $stmt->bind_param('ssssss', $name, $email, $password, $phone, $cnicParam, $role);
    $stmt->execute();
    $stmt->close();

    echo json_encode(['status' => 'success', 'message' => 'Account Created']);
} catch (mysqli_sql_exception $e) {
    if ((int)$e->getCode() === 1062) {
        $msg = stripos($e->getMessage(), 'cnic') !== false
            ? 'This CNIC is already registered.'
            : 'This email is already registered.';
        echo json_encode(['status' => 'error', 'message' => $msg]);
        exit;
    }
    error_log('register.php DB error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => 'Database error during registration.']);
} finally {
    if (isset($conn) && $conn instanceof mysqli) {
        $conn->close();
    }
}