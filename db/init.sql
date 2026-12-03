CREATE TABLE IF NOT EXISTS pedidos (
 id BIGINT AUTO_INCREMENT PRIMARY KEY,
 request_id VARCHAR(100) NOT NULL UNIQUE,
 producto VARCHAR(120) NOT NULL,
 cantidad INT NOT NULL,
 estado ENUM('pendiente','en_preparacion','listo') NOT NULL DEFAULT 'pendiente',
 creado TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
