<?php
include 'db_connect.php';

// JSON Header
header('Content-Type: application/json');

// --- LOGIC START ---

// Base Query: Properties + Owner Name
$sql_base = "SELECT p.*, u.name AS owner_name 
             FROM properties p 
             LEFT JOIN users u ON p.owner_email = u.email";

if (isset($_GET['owner_email'])) {
    // SCENARIO 1: OWNER VIEW
    // Owner ko apni saari properties dikhani hain
    $owner_email = $_GET['owner_email'];
    $sql = "$sql_base WHERE p.owner_email = '$owner_email' ORDER BY p.id DESC";

} elseif (isset($_GET['id'])) {
    // SCENARIO 2: SINGLE PROPERTY DETAILS
    $id = $_GET['id'];
    $sql = "$sql_base WHERE p.id = '$id'";

} elseif (isset($_GET['tenant_email'])) {
    // SCENARIO 3: LOGGED-IN TENANT (Ali vs Ahmed Logic)
    $tenant_email = $_GET['tenant_email'];
    
    // Logic: 
    // 1. Ya tou Property 'Available' ho (Sabke liye)
    // 2. YA PHIR Property 'Occupied' ho, lekin usay isi tenant ne 'Booked' kiya ho (Requests table check karega)
    
    $sql = "$sql_base 
            WHERE p.status = 'Available' 
            OR (p.id IN (SELECT property_id FROM requests WHERE tenant_email = '$tenant_email' AND status = 'Booked')) 
            ORDER BY p.id DESC";

} else {
    // SCENARIO 4: GUEST VIEW (Not Logged In)
    // Sirf Available dikhao
    $sql = "$sql_base WHERE p.status = 'Available' ORDER BY p.id DESC";
}

// QUERY EXECUTION
$result = $conn->query($sql);

$data = [];
if ($result) {
    while($row = $result->fetch_assoc()) {
        $data[] = $row;
    }
}

echo json_encode($data);
$conn->close();
?>