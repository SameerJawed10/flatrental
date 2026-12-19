<?php
// api/admin_dashboard.php

// 1. Error Reporting ON (Taaki blank screen na aye)
error_reporting(E_ALL);
ini_set('display_errors', 1);

include 'db_connect.php';
header('Content-Type: application/json');

$response = [
    "stats" => ["total_users" => 0, "total_props" => 0, "total_reqs" => 0],
    "users" => [],
    "properties" => []
];

if ($conn) {
    // --- 1. GET STATS ---
    // Users Count
    $res = $conn->query("SELECT COUNT(*) as count FROM users");
    if($res) $response['stats']['total_users'] = $res->fetch_assoc()['count'];

    // Properties Count
    $res = $conn->query("SELECT COUNT(*) as count FROM properties");
    if($res) $response['stats']['total_props'] = $res->fetch_assoc()['count'];

    // Requests Count (Check if table exists first)
    $check_req = $conn->query("SHOW TABLES LIKE 'requests'");
    if($check_req && $check_req->num_rows > 0) {
        $res = $conn->query("SELECT COUNT(*) as count FROM requests");
        if($res) $response['stats']['total_reqs'] = $res->fetch_assoc()['count'];
    }

    // --- 2. GET USERS ---
    $users_sql = "SELECT id, name, email, phone, role FROM users ORDER BY id DESC LIMIT 20";
    $users_res = $conn->query($users_sql);
    if ($users_res) {
        while($row = $users_res->fetch_assoc()) {
            $response['users'][] = $row;
        }
    }

    // --- 3. GET PROPERTIES ---
    // IMPORTANT: Aapke table mein 'owner_email' hai, 'owner_id' nahi.
    $props_sql = "SELECT id, title, city, price, status, owner_email FROM properties ORDER BY id DESC LIMIT 20";
    $props_res = $conn->query($props_sql);
    if ($props_res) {
        while($row = $props_res->fetch_assoc()) {
            $response['properties'][] = $row;
        }
    }
}

echo json_encode($response);
$conn->close();
?>