<?php
include 'db_connect.php';

header('Content-Type: application/json');

// Check karein ke email aayi hai ya nahi
if (isset($_GET['email'])) {
    $email = $_GET['email'];

    // Database se user ka latest data mangwayein
    // Hum name, avatar, aur role mangwa rahe hain
    $sql = "SELECT name, email, phone, cnic, avatar, role FROM users WHERE email='$email'";
    $result = $conn->query($sql);

    if ($result->num_rows > 0) {
        $user = $result->fetch_assoc();
        
        // Agar avatar path mein masla ho tou yahan fix kar sakte hain (Optional)
        // lekin filhal seedha data bhej rahe hain
        echo json_encode(["status" => "success", "user" => $user]);
    } else {
        echo json_encode(["status" => "error", "message" => "User database mein nahi mila"]);
    }
} else {
    echo json_encode(["status" => "error", "message" => "Email provide nahi ki gayi"]);
}

$conn->close();
?>