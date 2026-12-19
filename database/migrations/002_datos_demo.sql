-- =====================================================================
-- Datos de DEMOSTRACIÓN para la maqueta académica (no son datos reales).
-- Se puede volver a ejecutar: vacía las tablas y vuelve a crear ciudades, rutas y buses.
-- Después ejecuta 003, que crea las salidas (viajes) y los asientos ocupados.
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

-- Flota de demostración: 10 buses por servicio (el servicio se guarda en "modelo")
INSERT INTO bus (placa, modelo, marca, capacidad, id_terminal, id_empresa)
SELECT 'DEM-' || lpad(((t.n - 1) * 10 + u)::text, 3, '0'), t.s, 'Demostración', 40,
       (SELECT t2.id_terminal FROM terminal t2 JOIN ciudad c USING (id_ciudad) WHERE c.nombre = 'Lima'),
       (SELECT id_empresa FROM empresa LIMIT 1)
FROM unnest(ARRAY['Cruzero Suite','Cruzero Evolution','Cruzero Plus','Confort Suite','Ica Line Express','Confort'])
     WITH ORDINALITY AS t(s, n)
CROSS JOIN generate_series(1, 10) AS u;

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

-- Temporadas altas (demostración): en esas fechas las rutas demandadas suman salidas extra.
CREATE TABLE IF NOT EXISTS temporada (
  id_temporada   serial PRIMARY KEY,
  nombre         varchar(60) NOT NULL,
  fecha_inicio   date NOT NULL,
  fecha_fin      date NOT NULL CHECK (fecha_fin >= fecha_inicio),
  salidas_extra  int4 NOT NULL DEFAULT 2 CHECK (salidas_extra BETWEEN 0 AND 4)
);
DELETE FROM temporada;
INSERT INTO temporada (nombre, fecha_inicio, fecha_fin, salidas_extra)
SELECT x.nombre, x.inicio, x.fin, 2
FROM generate_series(EXTRACT(YEAR FROM CURRENT_DATE)::int - 1, EXTRACT(YEAR FROM CURRENT_DATE)::int + 1) AS y(a)
CROSS JOIN LATERAL (VALUES
  ('Fiestas de fin de año y verano', make_date(y.a, 12, 15), make_date(y.a + 1, 3, 15)),
  ('Fiestas Patrias y vacaciones de medio año', make_date(y.a, 7, 15), make_date(y.a, 8, 10))
) AS x(nombre, inicio, fin);

-- Viajes y asientos ocupados: los crea la función transporte.generar_viajes_dia (en 003).
--  * Al ejecutar 003 se cargan 14 días de las rutas demandadas (Lima y ciudades principales).
--  * Las demás rutas se generan (y se guardan) la primera vez que alguien busca esa fecha.
-- Pasajero de demostración, dueño de los asientos ocupados al azar.
INSERT INTO pasajero (nombres, apellidos, dni) VALUES ('Pasajero', 'Demostración', '00000000');
