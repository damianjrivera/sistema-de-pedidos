<?php
class OrderDetails {
    private $conn;
    private $table_name = "detalles_pedido";

    public function __construct($db) {
        $this->conn = $db;
    }

    public function getByDate($fecha) {
        try {
            $query = "SELECT 
                dp.id AS detalle_id,
                dp.pedido_id,
                p.nombre AS producto_nombre,
                dp.cantidad,
                dp.precio_unitario,
                dp.subtotal,
                ped.comentarios,
                TIME(ped.fecha_hora) AS hora_pedido,
                ped.tipo,
                ped.estado,
                ped.estado_pago,
                ped.aumento,
                ped.descuento
            FROM detalles_pedido dp
            JOIN productos p ON dp.producto_id = p.id
            JOIN pedidos ped ON dp.pedido_id = ped.id
            WHERE DATE(ped.fecha_hora) = :fecha
            ORDER BY ped.fecha_hora DESC";
            
            $stmt = $this->conn->prepare($query);
            $stmt->bindParam(":fecha", $fecha);
            $stmt->execute();
            
            $detalles = [];
            
            while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
                // Formatea la hora para mostrarla de manera más amigable
                $row['hora_pedido'] = date('H:i', strtotime($row['hora_pedido']));
                
                // Asegurarse de que aumento y descuento sean valores numéricos
                $row['aumento'] = floatval($row['aumento'] ?? 0);
                $row['descuento'] = floatval($row['descuento'] ?? 0);
                
                $detalles[] = $row;
            }
            
            return $detalles;
            
        } catch(PDOException $e) {
            throw new Exception("Error al obtener detalles de pedidos: " . $e->getMessage());
        }
    }
}
?>