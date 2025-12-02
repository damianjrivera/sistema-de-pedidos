<?php
// Configuración inicial
ini_set('display_errors', 0);
error_reporting(E_ALL);

// Headers
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: GET");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

// Manejador de errores personalizado
function exception_error_handler($severity, $message, $file, $line) {
    throw new ErrorException($message, 0, $severity, $file, $line);
}
set_error_handler("exception_error_handler");

try {
    require_once '../config/database.php';
    require_once '../models/OrderDetails.php';

    $database = new Database();
    $db = $database->getConnection();
    
    if (!$db) {
        throw new Exception("Error de conexión a la base de datos");
    }
    
    $orderDetails = new OrderDetails($db);
    $method = $_SERVER['REQUEST_METHOD'];

    // Manejar preflight CORS request
    if ($method === "OPTIONS") {
        http_response_code(200);
        exit();
    }

    if ($method !== 'GET') {
        http_response_code(405);
        echo json_encode([
            "success" => false,
            "error" => "Método no permitido"
        ]);
        exit();
    }

    // Obtener la fecha de la consulta
    $fecha = isset($_GET['fecha']) ? $_GET['fecha'] : date('Y-m-d');

    // Validar formato de fecha
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $fecha)) {
        throw new Exception("Formato de fecha inválido. Use YYYY-MM-DD");
    }

    $detalles = $orderDetails->getByDate($fecha);
    
    if ($detalles === false) {
        throw new Exception("Error al obtener los detalles de pedidos");
    }
    
    echo json_encode([
        "success" => true,
        "fecha" => $fecha,
        "detalles" => $detalles
    ]);

} catch (Exception $e) {
    // Registrar el error en los logs
    error_log("Error en pedidos_por_fecha.php: " . $e->getMessage());
    error_log("Stack trace: " . $e->getTraceAsString());
    
    $httpCode = 500;
    if (strpos($e->getMessage(), "inválido") !== false) {
        $httpCode = 400;
    }
    
    http_response_code($httpCode);
    echo json_encode([
        "success" => false,
        "error" => $e->getMessage(),
        "details" => [
            "file" => basename($e->getFile()),
            "line" => $e->getLine()
        ]
    ]);
}
?>