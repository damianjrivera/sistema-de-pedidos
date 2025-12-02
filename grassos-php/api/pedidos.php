<?php
ini_set('display_errors', 0);
error_reporting(E_ALL);

// Headers
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: POST, GET, PUT, DELETE");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

function exception_error_handler($severity, $message, $file, $line) {
    throw new ErrorException($message, 0, $severity, $file, $line);
}
set_error_handler("exception_error_handler");

function validarDatosPedido($data) {
    $camposRequeridos = ['items', 'total', 'estado', 'estado_pago', 'tipo'];
    foreach ($camposRequeridos as $campo) {
        if (!isset($data[$campo])) {
            throw new Exception("Campo requerido faltante: {$campo}");
        }
    }
    
    if (!is_array($data['items']) || empty($data['items'])) {
        throw new Exception("El pedido debe contener al menos un item");
    }
    
    return true;
}

try {
    require_once '../config/database.php';
    require_once '../models/Order.php';

    $database = new Database();
    $db = $database->getConnection();
    
    if (!$db) {
        throw new Exception("Error de conexión a la base de datos");
    }
    
    $order = new Order($db);
    $method = $_SERVER['REQUEST_METHOD'];

    if ($method === "OPTIONS") {
        http_response_code(200);
        exit();
    }

    $path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
    $pathSegments = explode('/', $path);
    $orderId = null;
    $action = null;

    // Buscar ID y acción en la URL
    foreach ($pathSegments as $key => $segment) {
        if (is_numeric($segment)) {
            $orderId = (int)$segment;
            if (isset($pathSegments[$key + 1])) {
                $action = $pathSegments[$key + 1];
            }
            break;
        }
    }

    switch($method) {
        case 'GET':
            $orders = $order->getActive();
            if ($orders === false) {
                throw new Exception("Error al obtener los pedidos");
            }
            echo json_encode($orders);
            break;

        case 'POST':
            $jsonData = file_get_contents("php://input");
            if (!$jsonData) {
                throw new Exception("No se recibieron datos");
            }

            $data = json_decode($jsonData, true);
            if (json_last_error() !== JSON_ERROR_NONE) {
                throw new Exception("JSON inválido: " . json_last_error_msg());
            }

            validarDatosPedido($data);
            
            $result = $order->create($data);
            
            if ($result['success']) {
                http_response_code(201);
                echo json_encode([
                    "success" => true,
                    "message" => "Pedido creado correctamente",
                    "id" => $result['id']
                ]);
            } else {
                throw new Exception($result['error'] ?? "Error al crear el pedido");
            }
            break;

        case 'PUT':
            if (!$orderId) {
                throw new Exception("ID de pedido no proporcionado");
            }

            $jsonData = file_get_contents("php://input");
            if (!$jsonData) {
                throw new Exception("No se recibieron datos");
            }

            $data = json_decode($jsonData, true);
            if (json_last_error() !== JSON_ERROR_NONE) {
                throw new Exception("JSON inválido: " . json_last_error_msg());
            }

            if ($action === 'estado') {
                if (!isset($data['estado'])) {
                    throw new Exception("Estado no proporcionado");
                }
                $result = $order->updateStatus($orderId, $data['estado']);
                $message = "Estado del pedido actualizado";
            } 
            else if ($action === 'pago') {
                if (!isset($data['estado_pago'])) {
                    throw new Exception("Estado de pago no proporcionado");
                }
                $result = $order->updatePaymentStatus($orderId, $data['estado_pago']);
                $message = "Estado de pago actualizado";
            }
            else {
                validarDatosPedido($data);
                $result = $order->update($orderId, $data);
                $message = "Pedido actualizado correctamente";
            }

            if ($result) {
                echo json_encode([
                    "success" => true,
                    "message" => $message
                ]);
            } else {
                throw new Exception("Error al actualizar el pedido");
            }
            break;

        case 'DELETE':
            http_response_code(405);
            echo json_encode([
                "success" => false,
                "error" => "Método no implementado"
            ]);
            break;

        default:
            http_response_code(405);
            echo json_encode([
                "success" => false,
                "error" => "Método no permitido"
            ]);
            break;
    }

} catch (Exception $e) {
    error_log("Error en pedidos.php: " . $e->getMessage());
    error_log("Stack trace: " . $e->getTraceAsString());
    
    $httpCode = 500;
    if (strpos($e->getMessage(), "no proporcionado") !== false) {
        $httpCode = 400;
    } else if (strpos($e->getMessage(), "no encontrado") !== false) {
        $httpCode = 404;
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