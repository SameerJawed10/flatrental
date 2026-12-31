<?php
include 'db_connect.php';

header('Content-Type: application/json');

$data = json_decode(file_get_contents("php://input"));
$id   = isset($data->id) ? (int)$data->id : 0;
$type = isset($data->type) ? (string)$data->type : '';

if ($id <= 0 || ($type !== 'user' && $type !== 'property')) {
    echo json_encode(["status" => "error", "message" => "Invalid delete request"]);
    $conn->close();
    exit;
}

$conn->begin_transaction();
try {
    if ($type === 'user') {
        $email = '';
        $uLookup = $conn->prepare("SELECT email FROM users WHERE id = ? LIMIT 1");
        $uLookup->bind_param("i", $id);
        $uLookup->execute();
        $uRes = $uLookup->get_result();
        if ($uRow = $uRes->fetch_assoc()) {
            $email = (string)$uRow['email'];
        }
        $uLookup->close();

        if ($email !== '') {
            $delReq = $conn->prepare("DELETE FROM requests WHERE tenant_email = ? OR owner_email = ?");
            $delReq->bind_param("ss", $email, $email);
            $delReq->execute();
            $delReq->close();

            $delNotif = $conn->prepare("DELETE FROM notifications WHERE user_email = ?");
            $delNotif->bind_param("s", $email);
            $delNotif->execute();
            $delNotif->close();

            $delProps = $conn->prepare("DELETE FROM properties WHERE owner_email = ?");
            $delProps->bind_param("s", $email);
            $delProps->execute();
            $delProps->close();
        }

        $delUser = $conn->prepare("DELETE FROM users WHERE id = ?");
        $delUser->bind_param("i", $id);
        if (!$delUser->execute()) {
            throw new Exception("Error deleting user: " . $delUser->error);
        }
        $affected = $delUser->affected_rows;
        $delUser->close();

        if ($affected === 0) {
            throw new Exception("User not found in database");
        }
    } else {
        $delReq = $conn->prepare("DELETE FROM requests WHERE property_id = ?");
        $delReq->bind_param("i", $id);
        $delReq->execute();
        $delReq->close();

        $delProp = $conn->prepare("DELETE FROM properties WHERE id = ?");
        $delProp->bind_param("i", $id);
        if (!$delProp->execute()) {
            throw new Exception("Error deleting property: " . $delProp->error);
        }
        $affected = $delProp->affected_rows;
        $delProp->close();

        if ($affected === 0) {
            throw new Exception("Property not found in database");
        }
    }

    $conn->commit();
    echo json_encode(["status" => "success", "message" => "Item Deleted"]);
} catch (Exception $e) {
    $conn->rollback();
    echo json_encode(["status" => "error", "message" => $e->getMessage()]);
}

$conn->close();
?>