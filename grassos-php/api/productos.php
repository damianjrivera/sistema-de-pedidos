<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");

require_once '../config/database.php';  
require_once '../models/Product.php';   
try {
    $database = new Database();
    $db = $database->getConnection();
    
    if (!$db) {
        throw new Exception("No se pudo conectar a la base de datos");
    }

    $product = new Product($db);
    $stmt = $product->getAll();
    $products = [];

    while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
        array_push($products, [
            "id" => $row['id'],
            "nombre" => $row['nombre'],
            "precio" => floatval($row['precio']),
            "categoria" => $row['categoria'],
            "disponible" => (bool)$row['disponible']
        ]);
    }

    echo json_encode($products);
} catch (Exception $e) {
    echo json_encode([
        "error" => true,
        "message" => $e->getMessage()
    ]);
}
?>