<?php
// api/db_connect.php

// 1. Error Reporting ON karein
// error_reporting(E_ALL);
// ini_set('display_errors', 1);

$servername = "dreamhome-rds.cd6wiicosd88.ap-southeast-2.rds.amazonaws.com";
$username = "admin";
$password = "dreamhomedb123+";
$dbname = "dreamhome_db"; 

// 2. Connection banayein
$conn = new mysqli($servername, $username, $password, $dbname);

// 3. Agar Connection Fail ho, to JSON error bhej kar exit karein
if ($conn->connect_error) {
    header('Content-Type: application/json');
    die(json_encode(["status" => "error", "message" => "Database Connection Failed: " . $conn->connect_error]));
}
?>
