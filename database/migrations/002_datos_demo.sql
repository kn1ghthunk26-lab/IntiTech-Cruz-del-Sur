-- =====================================================================
-- Datos de DEMOSTRACIÓN para la maqueta académica (no son datos reales).
-- Se puede volver a ejecutar: vacía las tablas y vuelve a generar 14 días de viajes
-- a partir de la fecha en que se ejecuta.
-- =====================================================================
SET search_path TO "transporte", public;

TRUNCATE boleto, reserva, viaje, ruta, asiento, bus, terminal, empleado, ciudad, empresa, rol, pasajero
  RESTART IDENTITY CASCADE;

INSERT INTO rol (nombre, descripcion) VALUES
  ('ADMIN', 'Administrador del sistema'),
  ('VENDEDOR', 'Atención en terminal'),
  ('CONDUCTOR', 'Conductor de bus');

INSERT INTO empresa (nombre, ruc, telefono, correo, direccion) VALUES
  ('Maqueta Cruz del Sur (demo)', '20000000001', '000000000', 'demo@ejemplo.com', 'Dirección referencial');

-- Ciudades: Lima + las 24 de la maqueta (mismas que frontend/src/data.js)
INSERT INTO ciudad (nombre, departamento, region) VALUES
  ('Lima', 'Lima', 'Costa Central'),
  ('Trujillo', 'La Libertad', 'Costa Norte'), ('Chiclayo', 'Lambayeque', 'Costa Norte'),
  ('Piura', 'Piura', 'Costa Norte'), ('Chimbote', 'Áncash', 'Costa Norte'),
  ('Chepén', 'La Libertad', 'Costa Norte'), ('Pacasmayo', 'La Libertad', 'Costa Norte'),
  ('Huancayo', 'Junín', 'Centro y Selva Central'), ('Jauja', 'Junín', 'Centro y Selva Central'),
  ('Huaraz', 'Áncash', 'Centro y Selva Central'), ('Pasco', 'Pasco', 'Centro y Selva Central'),
  ('Oxapampa', 'Pasco', 'Centro y Selva Central'), ('La Merced', 'Junín', 'Centro y Selva Central'),
  ('Ica', 'Ica', 'Costa Sur'), ('Paracas', 'Ica', 'Costa Sur'), ('Nasca', 'Ica', 'Costa Sur'),
  ('Marcona', 'Ica', 'Costa Sur'), ('Chala', 'Arequipa', 'Costa Sur'), ('Camaná', 'Arequipa', 'Costa Sur'),
  ('Arequipa', 'Arequipa', 'Sierra Sur'), ('Cusco', 'Cusco', 'Sierra Sur'), ('Puno', 'Puno', 'Sierra Sur'),
  ('Juliaca', 'Puno', 'Sierra Sur'), ('Ayacucho', 'Ayacucho', 'Sierra Sur'), ('Abancay', 'Apurímac', 'Sierra Sur');

INSERT INTO terminal (id_empresa, nombre, direccion, id_ciudad)
SELECT (SELECT id_empresa FROM empresa LIMIT 1), 'Terminal ' || nombre, 'Dirección referencial', id_ciudad
FROM ciudad;

-- Un bus de demostración por servicio (el servicio se guarda en "modelo")
INSERT INTO bus (placa, modelo, marca, capacidad, id_terminal, id_empresa)
SELECT 'DEM-' || lpad(n::text, 3, '0'), s, 'Demostración', 40,
       (SELECT t.id_terminal FROM terminal t JOIN ciudad c USING (id_ciudad) WHERE c.nombre = 'Lima'),
       (SELECT id_empresa FROM empresa LIMIT 1)
FROM unnest(ARRAY['Cruzero Suite','Cruzero Evolution','Cruzero Plus','Confort Suite','Ica Line Express','Confort'])
     WITH ORDINALITY AS t(s, n);

-- 40 asientos por bus
INSERT INTO asiento (id_bus, numero, piso, tipo)
SELECT b.id_bus, g, 1, 'NORMAL' FROM bus b, generate_series(1, 40) g;

-- Rutas entre todas las ciudades, en ambos sentidos (distancia y duración sin definir: dato pendiente)
INSERT INTO ruta (id_ciudad_origen, id_ciudad_destino, id_terminal_origen, id_terminal_destino)
SELECT o.id_ciudad, d.id_ciudad, to_.id_terminal, td_.id_terminal
FROM ciudad o
JOIN ciudad d ON d.id_ciudad <> o.id_ciudad
JOIN terminal to_ ON to_.id_ciudad = o.id_ciudad
JOIN terminal td_ ON td_.id_ciudad = d.id_ciudad;

-- Viajes: 14 días desde que se ejecuta este script.
-- Rutas con Lima: 3 salidas diarias (servicios distintos). Resto de rutas: 1 salida diaria.
-- Hora de salida y tarifa según el servicio (tarifas de demostración).
INSERT INTO viaje (id_ruta, id_bus, fecha_salida, fecha_llegada, estado, precio_base, id_terminal_salida, id_terminal_llegada)
SELECT r.id_ruta, b.id_bus,
       (CURRENT_DATE + d.n) + h.hora,
       (CURRENT_DATE + d.n) + h.hora + INTERVAL '14 hours',
       'PROGRAMADO', h.tarifa, r.id_terminal_origen, r.id_terminal_destino
FROM ruta r
JOIN ciudad co ON co.id_ciudad = r.id_ciudad_origen
JOIN ciudad cd ON cd.id_ciudad = r.id_ciudad_destino
CROSS JOIN generate_series(0, 13) AS d(n)
CROSS JOIN LATERAL generate_series(0, CASE WHEN 'Lima' IN (co.nombre, cd.nombre) THEN 2 ELSE 0 END) AS k(n)
JOIN LATERAL (
  SELECT b2.* FROM bus b2 ORDER BY b2.id_bus
  OFFSET ((r.id_ruta + d.n + k.n * 2) % (SELECT COUNT(*) FROM bus)) LIMIT 1
) b ON TRUE
JOIN (VALUES
  ('Cruzero Suite', TIME '20:00', 180), ('Cruzero Evolution', TIME '21:00', 140),
  ('Cruzero Plus', TIME '19:30', 100), ('Confort Suite', TIME '22:00', 200),
  ('Ica Line Express', TIME '08:00', 60), ('Confort', TIME '21:30', 120)
) AS h(servicio, hora, tarifa) ON h.servicio = b.modelo;

-- Un pasajero de demostración y asientos ocupados (mismos números que la simulación del frontend)
INSERT INTO pasajero (nombres, apellidos, dni) VALUES ('Pasajero', 'Demostración', '00000000');

INSERT INTO boleto (id_viaje, id_pasajero, id_asiento, codigo_boleto, precio, estado)
SELECT v.id_viaje, (SELECT id_pasajero FROM pasajero LIMIT 1), a.id_asiento,
       'DEMO-' || v.id_viaje || '-' || a.numero, v.precio_base, 'PAGADO'
FROM viaje v
JOIN asiento a ON a.id_bus = v.id_bus
WHERE a.numero IN (3, 4, 5, 6, 9, 10, 15, 17, 22, 23, 26, 30, 33);
