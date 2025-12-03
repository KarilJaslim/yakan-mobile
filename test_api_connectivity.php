<?php
// Simple test to check if API is accessible from mobile app

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

// Handle preflight OPTIONS request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

try {
    // Test database connection
    $pdo = new PDO('mysql:host=localhost;dbname=yakan_ecommerce', 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    // Test products table
    $stmt = $pdo->query('SELECT COUNT(*) as count FROM products');
    $productCount = $stmt->fetch(PDO::FETCH_ASSOC)['count'];
    
    // Test API endpoint
    $apiUrl = 'http://127.0.0.1:8000/api/v1/products';
    $context = stream_context_create([
        'http' => [
            'method' => 'GET',
            'header' => "Accept: application/json\r\n"
        ]
    ]);
    
    $apiResponse = @file_get_contents($apiUrl, false, $context);
    $apiData = $apiResponse ? json_decode($apiResponse, true) : null;
    
    echo json_encode([
        'success' => true,
        'message' => 'API connectivity test',
        'database_connected' => true,
        'product_count' => $productCount,
        'api_endpoint' => $apiUrl,
        'api_response' => $apiData,
        'mobile_ip_config' => [
            'web_localhost' => 'http://127.0.0.1:8000/api/v1',
            'android_emulator' => 'http://10.0.2.2:8000/api/v1',
            'machine_ip' => 'http://192.168.254.107:8000/api/v1'
        ],
        'instructions' => [
            'For web development: use http://127.0.0.1:8000/api/v1',
            'For Android emulator: use http://10.0.2.2:8000/api/v1',
            'For physical device: use http://192.168.254.107:8000/api/v1'
        ]
    ]);
    
} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage(),
        'message' => 'Database or API connection failed'
    ]);
}
?>
