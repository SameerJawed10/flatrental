<?php
include 'db_connect.php';

// Check if form was submitted
if ($_SERVER['REQUEST_METHOD'] == 'POST') {
    
    $email = $_POST['email']; // Is email ke zariye user dhundenge
    $name = $_POST['name'];
    $phone = $_POST['phone'];
    $cnic = $_POST['cnic'];
    
    // 1. Basic Update Query
    $sql = "UPDATE users SET name='$name', phone='$phone', cnic='$cnic' WHERE email='$email'";
    $conn->query($sql);

    // 2. Password Update (Agar user ne naya password dala hai tou)
    if (!empty($_POST['password'])) {
        $pass = $_POST['password'];
        $conn->query("UPDATE users SET password='$pass' WHERE email='$email'");
    }

    // 3. Avatar Image Update (Agar file select ki hai tou)
    if (isset($_FILES['avatar']) && $_FILES['avatar']['size'] > 0) {
        $target_dir = "../uploads/"; // Image yahan save hogi
        
        // Folder check (Agar nahi hai tou banao)
        if (!is_dir($target_dir)) { mkdir($target_dir, 0777, true); }

        $image_name = time() . "_" . basename($_FILES["avatar"]["name"]);
        $target_file = $target_dir . $image_name;
        $db_path = "uploads/" . $image_name; // Database mein ye path jayega

        if (move_uploaded_file($_FILES["avatar"]["tmp_name"], $target_file)) {
            $conn->query("UPDATE users SET avatar='$db_path' WHERE email='$email'");
            
            // Naya path wapas bhejo taaki JS localstorage update kar sake
            echo json_encode([
                "status" => "success", 
                "message" => "Profile & Image Updated", 
                "new_avatar" => $db_path
            ]);
            exit();
        }
    }

    // Success Response
    echo json_encode(["status" => "success", "message" => "Profile Updated Successfully"]);

} else {
    echo json_encode(["status" => "error", "message" => "Invalid Request"]);
}

$conn->close();
?>