<?php
header("Content-Type: application/json; charset=UTF-8");
echo json_encode([
    "success" => true,
    "message" => "La API está funcionando correctamente",
    "timestamp" => date("Y-m-d H:i:s")
]);
?>