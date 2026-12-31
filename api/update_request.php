<?php
include 'db_connect.php';

header('Content-Type: application/json');

$data = json_decode(file_get_contents("php://input"), true);

if (!isset($data['id'], $data['status'])) {
    echo json_encode(["status" => "error", "message" => "Invalid Data"]);
    $conn->close();
    exit;
}

$id           = (int)$data['id'];
$status       = trim((string)$data['status']);
$tenant_email = trim((string)($data['tenant_email'] ?? ''));

$stmt = $conn->prepare("UPDATE requests SET status = ? WHERE id = ?");
$stmt->bind_param("si", $status, $id);

if (!$stmt->execute()) {
    echo json_encode(["status" => "error", "message" => "DB Error: " . $stmt->error]);
    $stmt->close();
    $conn->close();
    exit;
}
$stmt->close();

// Lookup property_id for state persistence
$propertyId = 0;
$pStmt = $conn->prepare("SELECT property_id, tenant_email FROM requests WHERE id = ? LIMIT 1");
$pStmt->bind_param("i", $id);
$pStmt->execute();
$pRes = $pStmt->get_result();
if ($pRes && $row = $pRes->fetch_assoc()) {
    $propertyId = (int)$row['property_id'];
    if ($tenant_email === '' && !empty($row['tenant_email'])) {
        $tenant_email = (string)$row['tenant_email'];
    }
}
$pStmt->close();

if ($propertyId > 0) {
    if ($status === 'Approved') {
        $uProp = $conn->prepare("UPDATE properties SET status = 'Occupied' WHERE id = ?");
        $uProp->bind_param("i", $propertyId);
        $uProp->execute();
        $uProp->close();
        $rejStmt = $conn->prepare("SELECT id, tenant_email FROM requests WHERE property_id = ? AND id != ? AND status = 'Pending'");
        $rejStmt->bind_param("ii", $propertyId, $id);
        $rejStmt->execute();
        $rejRes = $rejStmt->get_result();
        while ($rej = $rejRes->fetch_assoc()) {
            $updRej = $conn->prepare("UPDATE requests SET status = 'Declined' WHERE id = ?");
            $updRej->bind_param("i", $rej['id']);
            $updRej->execute();
            $updRej->close();
            if (!empty($rej['tenant_email'])) {
                $rMsg = "Update: Property was approved for another tenant, so your request was declined.";
                $rType = "Declined";
                $rn = $conn->prepare("INSERT INTO notifications (user_email, message, type) VALUES (?, ?, ?)");
                $rn->bind_param("sss", $rej['tenant_email'], $rMsg, $rType);
                $rn->execute();
                $rn->close();
            }
        }
        $rejStmt->close();
    } elseif ($status === 'Declined' || $status === 'Rejected') {
        $chk = $conn->prepare("SELECT COUNT(*) AS cnt FROM requests WHERE property_id = ? AND status IN ('Pending', 'Approved')");
        $chk->bind_param("i", $propertyId);
        $chk->execute();
        $cRes = $chk->get_result()->fetch_assoc();
        $chk->close();
        if ((int)($cRes['cnt'] ?? 0) === 0) {
            $uProp = $conn->prepare("UPDATE properties SET status = 'Available' WHERE id = ?");
            $uProp->bind_param("i", $propertyId);
            $uProp->execute();
            $uProp->close();
        }
    }
}

if ($tenant_email !== '') {
    $msg = ($status === 'Approved')
        ? "Good News! Your request was Approved. Go to 'My Applications' to Pay & Book."
        : "Update: Your rental request was Declined by the owner.";

    $nStmt = $conn->prepare("INSERT INTO notifications (user_email, message, type) VALUES (?, ?, ?)");
    $nStmt->bind_param("sss", $tenant_email, $msg, $status);
    $nStmt->execute();
    $nStmt->close();
}

echo json_encode(["status" => "success", "message" => "Request Updated"]);
$conn->close();
