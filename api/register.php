<?php
include 'db_connect.php';

// Accept JSON data from frontend
$data = json_decode(file_get_contents("php://input"));

if(isset($data->email)) {
    $name = $data->name;
    $email = $data->email;
    $password = $data->password; // In production, use password_hash()
    $phone = $data->phone;
    $cnic = $data->cnic;
    $role = $data->role;

    // Check if email exists
    $check = $conn->query("SELECT * FROM users WHERE email='$email'");
    if($check->num_rows > 0) {
        echo json_encode(["status" => "error", "message" => "Email already exists"]);
    } else {
        $sql = "INSERT INTO users (name, email, password, phone, cnic, role) 
                VALUES ('$name', '$email', '$password', '$phone', '$cnic', '$role')";
        // ... Upar User Insert Query Hogi ... 
// $sql = "INSERT INTO users (name, email, role...) VALUES ...";
         if ($conn->query($sql) === TRUE) {
            echo json_encode(["status" => "success", "message" => "Account Created"]);
        } else {
            echo json_encode(["status" => "error", "message" => "Error: " . $conn->error]);
        }
    }

      
}
$conn->close();
?>