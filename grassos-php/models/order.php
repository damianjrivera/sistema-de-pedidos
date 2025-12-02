<?php
class Order {
    private $conn;
    private $table_name = "pedidos";

    public function __construct($db) {
        $this->conn = $db;
    }

    public function create($data) {
        try {
            $this->conn->beginTransaction();

     
            $query = "INSERT INTO " . $this->table_name . " 
        (tipo, total, subtotal, descuento, aumento, comentarios, estado, estado_pago, metodo_pago) 
        VALUES (:tipo, :total, :subtotal, :descuento, :aumento, :comentarios, :estado, :estado_pago, :metodo_pago)";

            $stmt = $this->conn->prepare($query);
            
            $total = floatval($data['total'] ?? 0);
            $subtotal = floatval($data['subtotal'] ?? 0);
            $descuento = floatval($data['descuento'] ?? 0);
            $aumento = floatval($data['aumento'] ?? 0);
            
            $stmt->bindParam(":tipo", $data['tipo']);
            $stmt->bindParam(":total", $total);
            $stmt->bindParam(":subtotal", $subtotal);
            $stmt->bindParam(":descuento", $descuento);
            $stmt->bindParam(":aumento", $aumento);
            $stmt->bindParam(":comentarios", $data['comentarios']);
            $stmt->bindParam(":estado", $data['estado']);
            $stmt->bindParam(":estado_pago", $data['estado_pago']);
            $stmt->bindParam(":metodo_pago", $data['metodo_pago']);

            
            $stmt->execute();
            
            $pedido_id = $this->conn->lastInsertId();

            foreach ($data['items'] as $item) {
                $query = "INSERT INTO detalles_pedido 
                        (pedido_id, producto_id, cantidad, precio_unitario, subtotal) 
                        VALUES (:pedido_id, :producto_id, :cantidad, :precio_unitario, :subtotal)";
                
                $stmt = $this->conn->prepare($query);
                
                $stmt->bindParam(":pedido_id", $pedido_id);
                $stmt->bindParam(":producto_id", $item['id']);
                $stmt->bindParam(":cantidad", $item['cantidad']);
                $stmt->bindParam(":precio_unitario", $item['precio']);
                $stmt->bindParam(":subtotal", $item['subtotal']);
                
                $stmt->execute();
            }

            $this->conn->commit();
            return ["success" => true, "id" => $pedido_id];
        } catch (Exception $e) {
            $this->conn->rollBack();
            return ["success" => false, "error" => $e->getMessage()];
        }
    }

    public function getActive() {
        try {
            $query = "SELECT p.*, 
                    d.cantidad, d.precio_unitario, d.subtotal, 
                    pr.nombre as producto_nombre, pr.id as producto_id
                    FROM " . $this->table_name . " p
                    LEFT JOIN detalles_pedido d ON p.id = d.pedido_id
                    LEFT JOIN productos pr ON d.producto_id = pr.id
                    WHERE p.estado != 'completado'
                    ORDER BY p.fecha_hora DESC";
            
            $stmt = $this->conn->prepare($query);
            $stmt->execute();
            
            $pedidos = [];
            $pedidoActual = null;
            
            while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
                if (!$pedidoActual || $pedidoActual['id'] !== $row['id']) {
                    if ($pedidoActual) {
                        $pedidos[] = $pedidoActual;
                    }
                    $pedidoActual = [
                        'id' => $row['id'],
                        'fecha_hora' => $row['fecha_hora'],
                        'estado' => $row['estado'],
                        'estado_pago' => $row['estado_pago'],
                        'tipo' => $row['tipo'],
                        'total' => $row['total'],
                        'subtotal' => $row['subtotal'],
                        'descuento' => $row['descuento'] ?? 0,
                        'aumento' => $row['aumento'] ?? 0,
                        'comentarios' => $row['comentarios'],
                        'metodo_pago' => $row['metodo_pago'],
                        
                        'items' => []
                    ];
                }
                
                if ($row['producto_nombre']) {
                    $pedidoActual['items'][] = [
                        'id' => $row['producto_id'],
                        'nombre' => $row['producto_nombre'],
                        'cantidad' => $row['cantidad'],
                        'precio' => $row['precio_unitario'],
                        'subtotal' => $row['subtotal']
                    ];
                }
            }
            
            if ($pedidoActual) {
                $pedidos[] = $pedidoActual;
            }
            
            return $pedidos;
            
        } catch(PDOException $e) {
            throw new Exception("Error al obtener pedidos activos: " . $e->getMessage());
        }
    }

    public function updateStatus($id, $estado) {
        try {
            $query = "UPDATE " . $this->table_name . "
                    SET estado = :estado" . 
                    ($estado === 'completado' ? ", fecha_completado = CURRENT_TIMESTAMP" : "") .
                    " WHERE id = :id";
            
            $stmt = $this->conn->prepare($query);
            $stmt->bindParam(":estado", $estado);
            $stmt->bindParam(":id", $id);
            
            return $stmt->execute();
        } catch(PDOException $e) {
            throw new Exception("Error al actualizar estado: " . $e->getMessage());
        }
    }

    public function updatePaymentStatus($id, $estado_pago) {
        try {
            $query = "UPDATE " . $this->table_name . "
                    SET estado_pago = :estado_pago
                    WHERE id = :id";
            
            $stmt = $this->conn->prepare($query);
            $stmt->bindParam(":estado_pago", $estado_pago);
            $stmt->bindParam(":id", $id);
            
            return $stmt->execute();
        } catch(PDOException $e) {
            throw new Exception("Error al actualizar estado de pago: " . $e->getMessage());
        }
    }

    public function update($id, $data) {
        try {
            if (!$id || !is_array($data)) {
                throw new Exception("Datos de pedido inválidos");
            }

            $requiredFields = [
                'total', 'subtotal', 'descuento', 'aumento', 
                'estado', 'estado_pago', 'comentarios', 'tipo', 'items', 'metodo_pago'
            ];
            foreach ($requiredFields as $field) {
                if (!isset($data[$field])) {
                    throw new Exception("Campo requerido faltante: {$field}");
                }
            }

            if (!is_array($data['items'])) {
                throw new Exception("El formato de los items es inválido");
            }

            $this->conn->beginTransaction();
                
            // Actualizar la información principal del pedido
            $query = "UPDATE pedidos SET 
          total = :total,
          subtotal = :subtotal,
          descuento = :descuento,
          aumento = :aumento,
          estado = :estado,
          estado_pago = :estado_pago,
          comentarios = :comentarios,
          tipo = :tipo,
          metodo_pago = :metodo_pago
          WHERE id = :id";
                      
            $stmt = $this->conn->prepare($query);
            
            // Convertir valores numéricos
            $total = floatval($data['total']);
            $subtotal = floatval($data['subtotal']);
            $descuento = floatval($data['descuento']);
            $aumento = floatval($data['aumento']);
            
            $stmt->bindParam(":total", $total);
            $stmt->bindParam(":subtotal", $subtotal);
            $stmt->bindParam(":descuento", $descuento);
            $stmt->bindParam(":aumento", $aumento);
            $stmt->bindParam(":estado", $data['estado']);
            $stmt->bindParam(":estado_pago", $data['estado_pago']);
            $stmt->bindParam(":metodo_pago", $data['metodo_pago']);
            $stmt->bindParam(":comentarios", $data['comentarios']);
            $stmt->bindParam(":tipo", $data['tipo']);
            $stmt->bindParam(":id", $id);
            
            if (!$stmt->execute()) {
                throw new Exception("Error al actualizar el pedido principal");
            }
            
            if ($stmt->rowCount() === 0) {
                throw new Exception("No se encontró el pedido con ID: {$id}");
            }
            
            $query = "DELETE FROM detalles_pedido WHERE pedido_id = :pedido_id";
            $stmt = $this->conn->prepare($query);
            $stmt->bindParam(":pedido_id", $id);
            
            if (!$stmt->execute()) {
                throw new Exception("Error al eliminar los items anteriores");
            }
            
            foreach ($data['items'] as $item) {
                if (!isset($item['id']) || !isset($item['cantidad']) || !isset($item['precio']) || !isset($item['subtotal'])) {
                    throw new Exception("Datos de item incompletos");
                }

                $query = "INSERT INTO detalles_pedido 
                          (pedido_id, producto_id, cantidad, precio_unitario, subtotal) 
                          VALUES (:pedido_id, :producto_id, :cantidad, :precio, :subtotal)";
                          
                $stmt = $this->conn->prepare($query);
                
                $stmt->bindParam(":pedido_id", $id);
                $stmt->bindParam(":producto_id", $item['id']);
                $stmt->bindParam(":cantidad", $item['cantidad']);
                $stmt->bindParam(":precio", $item['precio']);
                $stmt->bindParam(":subtotal", $item['subtotal']);
                
                if (!$stmt->execute()) {
                    throw new Exception("Error al insertar item del pedido");
                }
            }
            
            $this->conn->commit();
            return true;
            
        } catch (Exception $e) {
            if ($this->conn->inTransaction()) {
                $this->conn->rollBack();
            }
            throw new Exception("Error al actualizar pedido: " . $e->getMessage());
        }
    }
}
?>