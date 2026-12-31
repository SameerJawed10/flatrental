<?php
include 'db_connect.php';

header('Content-Type: application/json');

function dreamhome_normalize_img_path(?string $raw): string
{
    $raw = trim((string)$raw);
    if ($raw === '') {
        return '';
    }

    $parts  = array_map('trim', explode(',', $raw));
    $result = [];

    foreach ($parts as $item) {
        if ($item === '') {
            continue;
        }
        if (preg_match('#^https?://#i', $item)) {
            $result[] = $item;
            continue;
        }
        if (strpos($item, 's3://') === 0) {
            $withoutScheme = substr($item, 5);
            $slashPos      = strpos($withoutScheme, '/');
            $key           = ($slashPos !== false) ? substr($withoutScheme, $slashPos + 1) : '';
            if ($key !== '') {
                $result[] = 'api/s3_image.php?key=' . rawurlencode($key);
            }
            continue;
        }
        $clean = ltrim($item, '/');
        if (strpos($clean, 'properties/') === 0 || strpos($clean, 'avatars/') === 0) {
            $result[] = 'api/s3_image.php?key=' . rawurlencode($clean);
        } else {
            $result[] = $clean;
        }
    }

    return implode(',', $result);
}

$sql_base = "SELECT p.*, u.name AS owner_name,
             EXISTS (
                 SELECT 1 FROM requests ra
                 WHERE ra.property_id = p.id AND ra.status = 'Approved'
             ) AS has_approved_request";

if (isset($_GET['owner_email']) && $_GET['owner_email'] !== '') {
    $owner_email = $conn->real_escape_string($_GET['owner_email']);
    $sql = "$sql_base, NULL AS my_request_status, 0 AS is_favorited
            FROM properties p
            LEFT JOIN users u ON p.owner_email = u.email
            WHERE p.owner_email = '$owner_email'
            ORDER BY p.id DESC";
} elseif (isset($_GET['id']) && $_GET['id'] !== '') {
    $id = (int)$_GET['id'];
    $fav_expr = "0 AS is_favorited";
    if (isset($_GET['tenant_email']) && $_GET['tenant_email'] !== '') {
        $tenant_email = $conn->real_escape_string($_GET['tenant_email']);
        $fav_expr = "EXISTS (SELECT 1 FROM favorites f WHERE f.property_id = p.id AND f.user_email = '$tenant_email') AS is_favorited";
    }
    $sql = "$sql_base, NULL AS my_request_status, $fav_expr
            FROM properties p
            LEFT JOIN users u ON p.owner_email = u.email
            WHERE p.id = $id LIMIT 1";
} elseif (isset($_GET['tenant_email']) && $_GET['tenant_email'] !== '') {
    $tenant_email = $conn->real_escape_string($_GET['tenant_email']);
    $sql = "$sql_base,
            (
                SELECT r.status
                FROM requests r
                WHERE r.property_id = p.id AND r.tenant_email = '$tenant_email'
                ORDER BY r.id DESC
                LIMIT 1
            ) AS my_request_status,
            EXISTS (
                SELECT 1 FROM favorites f
                WHERE f.property_id = p.id AND f.user_email = '$tenant_email'
            ) AS is_favorited
            FROM properties p
            LEFT JOIN users u ON p.owner_email = u.email
            WHERE p.status IN ('Available', 'Requested')
               OR EXISTS (
                   SELECT 1 FROM requests rt
                   WHERE rt.property_id = p.id
                     AND rt.tenant_email = '$tenant_email'
                     AND rt.status IN ('Pending', 'Approved', 'Booked', 'Declined', 'Rejected')
               )
            ORDER BY p.id DESC";
} else {
    $sql = "$sql_base, NULL AS my_request_status, 0 AS is_favorited
            FROM properties p
            LEFT JOIN users u ON p.owner_email = u.email
            WHERE p.status IN ('Available', 'Requested')
            ORDER BY p.id DESC";
}

$result = $conn->query($sql);
$data = [];

if ($result) {
    while ($row = $result->fetch_assoc()) {
        $row['raw_img_path']       = $row['img_path'] ?? '';
        $row['img_path']           = dreamhome_normalize_img_path($row['img_path'] ?? '');
        $row['has_approved_request'] = (int)($row['has_approved_request'] ?? 0);
        $row['is_favorited']         = (int)($row['is_favorited'] ?? 0);
        $data[] = $row;
    }
}

echo json_encode($data);
$conn->close();
?>
