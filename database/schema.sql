CREATE DATABASE IF NOT EXISTS vuelos_db CHARACTER SET utf8mb4;
USE vuelos_db;

CREATE TABLE IF NOT EXISTS vuelos (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  numero_vuelo VARCHAR(6) NOT NULL,
  aerolinea VARCHAR(60) NOT NULL,
  origen VARCHAR(3) NOT NULL,
  destino VARCHAR(3) NOT NULL,
  fecha_salida DATETIME NOT NULL,
  fecha_llegada DATETIME NOT NULL,
  estado ENUM('programado','en_vuelo','aterrizado','cancelado') NOT NULL DEFAULT 'programado',
  capacidad INT NOT NULL,
  precio_base DECIMAL(10,2) NOT NULL,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY vuelo_unico (numero_vuelo),
  INDEX salidas (fecha_salida, id),
  CONSTRAINT formato CHECK (REGEXP_LIKE(numero_vuelo, '^[A-Z]{2}[0-9]{4}$', 'c')),
  CONSTRAINT empresa CHECK (CHAR_LENGTH(TRIM(aerolinea)) > 0),
  CONSTRAINT ruta CHECK (origen <> destino AND REGEXP_LIKE(origen,'^[A-Z]{3}$','c') AND REGEXP_LIKE(destino,'^[A-Z]{3}$','c')),
  CONSTRAINT cronologia CHECK (fecha_llegada > fecha_salida),
  CONSTRAINT plazas CHECK (capacidad > 0),
  CONSTRAINT tarifa CHECK (precio_base >= 0)
);

INSERT INTO vuelos
(numero_vuelo,aerolinea,origen,destino,fecha_salida,fecha_llegada,estado,capacidad,precio_base)
VALUES
('AV1234','Avianca','UIO','GYE','2027-01-11 06:10','2027-01-11 07:05','aterrizado',300,75.90),
('LA5678','LATAM','GYE','UIO','2027-01-11 07:25','2027-01-11 08:20','aterrizado',200,99.50),
('EQ9101','FAE','UIO','CUE','2027-01-11 08:15','2027-01-11 09:10','cancelado',100,00.90);

