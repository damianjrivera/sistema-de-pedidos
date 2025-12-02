<?php
if (!class_exists('Product')) {
    class Product {
        private $conn;
        private $table_name = "productos";

        public function __construct($db) {
            $this->conn = $db;
        }

        public function getAll() {
            try {
                $query = "SELECT id, nombre, precio, categoria, disponible FROM " . $this->table_name . " WHERE disponible = 1";
                $stmt = $this->conn->prepare($query);
                $stmt->execute();
                return $stmt;
            } catch(PDOException $e) {
                throw new Exception("Error al obtener productos: " . $e->getMessage());
            }
        }
    }
}
?>