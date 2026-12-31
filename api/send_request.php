<?php
include 'db_connect.php';

header('Content-Type: application/json');

$data = json_decode(file_get_contents("php://input"), true);

if (isset($data['property_id']) && isset($data['tenant_email'])) {
    $p_id    = (int)$data['property_id'];
    $t_email = trim((string)$data['tenant_email']);
    $o_email = trim((string)($data['owner_email'] ?? ''));
    $p_title = isset($data['property_title']) ? (string)$data['property_title'] : "Property #" . $p_id;

    if ($p_id <= 0 || $t_email === '') {
    if (strcasecmp($t_email, $o_email) === 0 && $o_email !== '') {
        echo json_encode(["status" => "error", "message" => "You cannot request your own property."]);
        $conn->close();
        exit;
    }

        echo json_encode(["status" => "error", "message" => "Invalid Data"]);
        $conn->close();
        exit;
    }

    // Fetch owner_email from DB if frontend didn't send it
    if ($o_email === '') {
        $ownerStmt = $conn->prepare("SELECT owner_email, title FROM properties WHERE id = ? LIMIT 1");
        if ($ownerStmt) {
            $ownerStmt->bind_param("i", $p_id);
            $ownerStmt->execute();
            $ownerRes = $ownerStmt->get_result();
            if ($ownerRow = $ownerRes->fetch_assoc()) {
                $o_email = (string)$ownerRow['owner_email'];
                if (!isset($data['property_title']) && !empty($ownerRow['title'])) {
                    $p_title = (string)$ownerRow['title'];
                }
            }
            $ownerStmt->close();
        }
    }

    // 1. Check Duplicate Request
    $checkStmt = $conn->prepare("SELECT id FROM requests WHERE property_id = ? AND tenant_email = ? LIMIT 1");
    $checkStmt->bind_param("is", $p_id, $t_email);
    $checkStmt->execute();
    $checkRes = $checkStmt->get_result();

    if ($checkRes && $checkRes->num_rows > 0) {
        $checkStmt->close();
        echo json_encode(["status" => "error", "message" => "Request already sent!"]);
        $conn->close();
        exit;
    }
    $checkStmt->close();

    // 2. Insert Request + Sync Property Status inside a transaction
    $conn->begin_transaction();
    try {
        $status = 'Pending';
        $insStmt = $conn->prepare(
            "INSERT INTO requests (property_id, tenant_email, owner_email, status) VALUES (?, ?, ?, ?)"
        );
        $insStmt->bind_param("isss", $p_id, $t_email, $o_email, $status);
        if (!$insStmt->execute()) {
            throw new Exception("DB Error: " . $insStmt->error);
        }
        $insStmt->close();

        // Sync property status from Available -> Requested
        $updStmt = $conn->prepare(
            "UPDATE properties SET status = 'Requested' WHERE id = ? AND status = 'Available'"
        );
        $updStmt->bind_param("i", $p_id);
        $updStmt->execute();
        $updStmt->close();

        // 3. Insert Notification for Owner
        if ($o_email !== '') {
            $msg  = "New Request: Tenant ($t_email) wants to rent $p_title";
            $type = 'info';
            $notifStmt = $conn->prepare(
                "INSERT INTO notifications (user_email, message, type) VALUES (?, ?, ?)"
            );
            $notifStmt->bind_param("sss", $o_email, $msg, $type);
            $notifStmt->execute();
            $notifStmt->close();
        }

        $conn->commit();
        echo json_encode(["status" => "success", "message" => "Request Sent & Owner Notified"]);
    } catch (Exception $e) {
        $conn->rollback();
        echo json_encode(["status" => "error", "message" => $e->getMessage()]);
    }
} else {
    echo json_encode(["status" => "error", "message" => "Invalid Data"]);
}

$conn->close();
?>