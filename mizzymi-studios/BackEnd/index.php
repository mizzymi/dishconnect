<?php
$backend_url = 'http://localhost:30082' . $_SERVER['REQUEST_URI'];

$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, $backend_url);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_HEADER, true);

// Forward method and body
curl_setopt($ch, CURLOPT_CUSTOMREQUEST, $_SERVER['REQUEST_METHOD']);
if ($_SERVER['REQUEST_METHOD'] === 'POST' || $_SERVER['REQUEST_METHOD'] === 'PUT') {
    $body = file_get_contents('php://input');
    curl_setopt($ch, CURLOPT_POSTFIELDS, $body);
}

// Forward headers
$headers = getallheaders();
$formatted = [];
foreach ($headers as $k => $v) {
    $formatted[] = "$k: $v";
}
curl_setopt($ch, CURLOPT_HTTPHEADER, $formatted);

$response = curl_exec($ch);
$header_size = curl_getinfo($ch, CURLINFO_HEADER_SIZE);
$header = substr($response, 0, $header_size);
$body = substr($response, $header_size);

// Set headers
foreach (explode("\r\n", $header) as $h) {
    if (stripos($h, 'Transfer-Encoding') === false) {
        header($h);
    }
}

echo $body;
