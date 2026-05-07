<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

$conn = new mysqli("localhost", "root", "", "bloodbank");
if ($conn->connect_error) die(json_encode(["error" => $conn->connect_error]));

$action = $_GET['action'] ?? '';

if ($action === 'getData') {
    $data = [];

    // Stock
    $res = $conn->query("SELECT blood_group AS bg, units FROM bloodstock");
    while ($r = $res->fetch_assoc()) $data['stock'][] = $r;

    // Donors
    $res = $conn->query("SELECT donor_id AS id, name, age, blood_group AS bg, phone, last_donated AS donated FROM donors");
    while ($r = $res->fetch_assoc()) $data['donors'][] = $r;

    // Requests
    $res = $conn->query("SELECT request_id AS id, patient_name AS patient, blood_group AS bg, units, status FROM bloodrequests");
    while ($r = $res->fetch_assoc()) $data['requests'][] = $r;

    // Alerts
    $res = $conn->query("SELECT alert_id AS id, message AS msg FROM alerts");
    while ($r = $res->fetch_assoc()) $data['alerts'][] = $r;

    echo json_encode($data);
}

if ($action === 'addStock') {
    $bg = $conn->real_escape_string($_POST['bg']);
    $units = (int)$_POST['units'];
    $conn->query("UPDATE bloodstock SET units = units + $units WHERE blood_group = '$bg'");
    echo json_encode(['ok' => true]);
}

if ($action === 'addDonor') {
    $name = $conn->real_escape_string($_POST['name']);
    $age = (int)$_POST['age'];
    $bg = $conn->real_escape_string($_POST['bg']);
    $phone = $conn->real_escape_string($_POST['phone']);
    $date = $conn->real_escape_string($_POST['date']);
    $conn->query("INSERT INTO donors (name, age, blood_group, phone, last_donated) VALUES ('$name', $age, '$bg', '$phone', '$date')");
    echo json_encode(['ok' => true]);
}

if ($action === 'addRequest') {
    $patient = $conn->real_escape_string($_POST['patient']);
    $bg = $conn->real_escape_string($_POST['bg']);
    $units = (int)$_POST['units'];
    $conn->query("INSERT INTO bloodrequests (patient_name, blood_group, units, status) VALUES ('$patient', '$bg', $units, 'Pending')");
    echo json_encode(['ok' => true]);
}

if ($action === 'approveReq') {
    $id = (int)$_POST['id'];
    $conn->query("CALL ApproveRequest($id)"); // uses your stored procedure!
    echo json_encode(['ok' => true]);
}

if ($action === 'rejectReq') {
    $id = (int)$_POST['id'];
    $conn->query("UPDATE bloodrequests SET status = 'Rejected' WHERE request_id = $id");
    echo json_encode(['ok' => true]);
}

if ($action === 'dismissAlert') {
    $id = (int)$_POST['id'];
    $conn->query("DELETE FROM alerts WHERE alert_id = $id");
    echo json_encode(['ok' => true]);
}
?>