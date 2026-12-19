-- =====================================================================
-- 003: pagos SIMULADOS, detección de fraude (demo), solicitudes de atención,
--      control de llegada y temporadas.
-- Solo AGREGA tablas y columnas (IF NOT EXISTS): no borra ni cambia datos.
-- Se puede ejecutar sobre una base que ya tenga 001 y 002.
-- Ningún pago es real: los montos y referencias son de demostración.
-- =====================================================================
SET search_path TO "transporte", public;

-- ---------------------------------------------------------------------
-- Orden de pago: agrupa los asientos reservados de una compra.
-- amount_cents se calcula SIEMPRE en el servidor (precio_base x asientos).
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS orden_pago (
  id_orden          bigserial PRIMARY KEY,
  codigo            varchar(30)  NOT NULL UNIQUE,          -- número de boleta (B001-000001)
  numero_reserva    varchar(30)  NOT NULL,                 -- número de reserva (RES-...)
  id_viaje          int8         NOT NULL REFERENCES viaje (id_viaje),
  id_pasajero       int8         NOT NULL REFERENCES pasajero (id_pasajero),
  cantidad_asientos int4         NOT NULL CHECK (cantidad_asientos BETWEEN 1 AND 4),
  asientos          int4[]       NOT NULL,                 -- números de asiento (historial)
  amount_cents      int8         NOT NULL CHECK (amount_cents >= 0),
  currency          char(3)      NOT NULL DEFAULT 'PEN',
  payment_method    varchar(20)  NOT NULL
                    CHECK (payment_method IN ('TARJETA', 'YAPE', 'PLIN', 'TRANSFERENCIA', 'EFECTIVO')),
  payment_status    varchar(20)  NOT NULL DEFAULT 'PENDIENTE'
                    CHECK (payment_status IN ('PENDIENTE', 'PAGADO', 'EN_REVISION', 'RECHAZADO', 'CANCELADO')),
  payment_reference varchar(40)  NOT NULL UNIQUE,
  payment_provider  varchar(40)  NOT NULL,                 -- p. ej. 'stripe-simulado', 'yape-simulado'
  payment_detail    jsonb        NOT NULL DEFAULT '{}',    -- solo datos NO sensibles (marca, últimos 4)
  risk_score        int4         NOT NULL DEFAULT 0 CHECK (risk_score BETWEEN 0 AND 100),
  risk_level        varchar(10)  NOT NULL DEFAULT 'BAJO' CHECK (risk_level IN ('BAJO', 'MEDIO', 'ALTO')),
  risk_reasons      jsonb        NOT NULL DEFAULT '[]',
  client_ip         varchar(64),
  client_country    char(2),
  created_at        timestamp(6) NOT NULL DEFAULT now(),
  paid_at           timestamp(6),
  reviewed_at       timestamp(6),
  reviewed_by       varchar(60),
  review_note       varchar(300)
);
CREATE INDEX IF NOT EXISTS idx_orden_pago_estado ON orden_pago (payment_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orden_pago_viaje ON orden_pago (id_viaje);
CREATE SEQUENCE IF NOT EXISTS boleta_numero_seq;

-- Cada reserva (asiento) puede pertenecer a una orden de pago.
ALTER TABLE reserva ADD COLUMN IF NOT EXISTS id_orden int8 REFERENCES orden_pago (id_orden) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_reserva_orden ON reserva (id_orden);
CREATE INDEX IF NOT EXISTS idx_reserva_viaje ON reserva (id_viaje);

-- ---------------------------------------------------------------------
-- Intentos de pago (también los rechazados): base para la puntuación de riesgo.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS intento_pago (
  id_intento     bigserial PRIMARY KEY,
  client_ip      varchar(64)  NOT NULL,
  documento      char(8),
  client_country char(2),
  payment_method varchar(20),
  amount_cents   int8,
  risk_score     int4,
  resultado      varchar(20)  NOT NULL,   -- REGISTRADO, EN_REVISION, ERROR
  id_orden       int8 REFERENCES orden_pago (id_orden) ON DELETE SET NULL,
  created_at     timestamp(6) NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_intento_ip_fecha ON intento_pago (client_ip, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_intento_doc_fecha ON intento_pago (documento, created_at DESC);

-- ---------------------------------------------------------------------
-- Solicitudes de atención: consultas, quejas, reclamos, sugerencias,
-- devoluciones y cambios. Las gestiona el administrador.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS solicitud (
  id_solicitud   bigserial PRIMARY KEY,
  tipo           varchar(20)  NOT NULL
                 CHECK (tipo IN ('CONSULTA', 'QUEJA', 'RECLAMO', 'SUGERENCIA', 'DEVOLUCION', 'CAMBIO')),
  nombre         varchar(100) NOT NULL,
  codigo_reserva varchar(30),
  mensaje        varchar(1000) NOT NULL,
  estado         varchar(20)  NOT NULL DEFAULT 'PENDIENTE'
                 CHECK (estado IN ('PENDIENTE', 'EN_PROCESO', 'ATENDIDA')),
  respuesta      varchar(1000),
  created_at     timestamp(6) NOT NULL DEFAULT now(),
  updated_at     timestamp(6)
);
CREATE INDEX IF NOT EXISTS idx_solicitud_estado ON solicitud (estado, created_at DESC);

-- ---------------------------------------------------------------------
-- Control de llegada de las unidades.
-- ---------------------------------------------------------------------
ALTER TABLE viaje ADD COLUMN IF NOT EXISTS fecha_salida_real  timestamp(6);
ALTER TABLE viaje ADD COLUMN IF NOT EXISTS fecha_llegada_real timestamp(6);

-- ---------------------------------------------------------------------
-- Temporadas (las usa 002 para sumar salidas en temporada alta).
-- Se crea aquí y también en 002, por si se ejecutan en otro orden.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS temporada (
  id_temporada   serial PRIMARY KEY,
  nombre         varchar(60) NOT NULL,
  fecha_inicio   date NOT NULL,
  fecha_fin      date NOT NULL CHECK (fecha_fin >= fecha_inicio),
  salidas_extra  int4 NOT NULL DEFAULT 2 CHECK (salidas_extra BETWEEN 0 AND 4)
);

-- ---------------------------------------------------------------------
-- Distribución de asientos por tipo de unidad (40 asientos en todas),
-- según las fichas de servicio de la página:
--  * Cruzero Suite (2 pisos):     piso 1: 1-12 cama 160° · piso 2: 13-40 cama 160°
--  * Cruzero Evolution (2 pisos): piso 1: 1-12 cama 160° · piso 2: 13-40 semicama 140°
--  * Confort Suite (2 pisos):     piso 1: 1-12 cama 160° · piso 2: 13-40 cama 180°
--  * Ica Line Express y Cruzero Plus (1 piso): 1-40 semicama 140°
--  * Confort (1 piso): 1-40 cama 180°
-- Las camas (160° y 180°) van en filas de 2 + 1; las semicamas en filas de 2 + 2.
-- Solo cambia piso y tipo: no borra asientos ni boletos.
-- ---------------------------------------------------------------------
UPDATE asiento a
   SET piso = CASE WHEN b.modelo IN ('Cruzero Suite', 'Cruzero Evolution', 'Confort Suite') AND a.numero > 12
                   THEN 2 ELSE 1 END,
       tipo = CASE
                WHEN b.modelo IN ('Cruzero Suite', 'Cruzero Evolution', 'Confort Suite') AND a.numero <= 12 THEN 'CAMA 160°'
                WHEN b.modelo = 'Cruzero Suite'     THEN 'CAMA 160°'
                WHEN b.modelo = 'Cruzero Evolution' THEN 'SEMICAMA 140°'
                WHEN b.modelo = 'Confort Suite'     THEN 'CAMA 180°'
                WHEN b.modelo = 'Confort'           THEN 'CAMA 180°'
                ELSE 'SEMICAMA 140°'
              END
  FROM bus b
 WHERE b.id_bus = a.id_bus
   AND b.modelo IN ('Cruzero Suite', 'Cruzero Evolution', 'Cruzero Plus', 'Confort Suite', 'Ica Line Express', 'Confort');

-- ---------------------------------------------------------------------
-- Salidas (viajes) bajo demanda.
-- Con muchas ciudades no conviene crear de antemano todas las combinaciones:
-- la primera vez que se busca una ruta en una fecha se crean sus salidas y sus
-- asientos ocupados al azar (6 a 15 por salida). Quedan guardados, así que
-- las siguientes consultas ven siempre lo mismo.
--  * Rutas DEMANDADAS (Lima con cualquier ciudad, o entre ciudades principales):
--    6 salidas por día, de la madrugada a la medianoche; en temporada alta +2.
--  * Rutas POCO DEMANDADAS: 3 salidas por día.
--  * El servicio rota por horario y ruta; la tarifa depende del servicio (demostración).
-- ---------------------------------------------------------------------
-- Gestión de rutas desde el panel: estado (ACTIVA / PAUSADA / RETIRADA), motivo de
-- la pausa y frecuencia propia. Una ruta que no está ACTIVA no genera ni vende salidas.
ALTER TABLE ruta ADD COLUMN IF NOT EXISTS estado varchar(10) NOT NULL DEFAULT 'ACTIVA';
ALTER TABLE ruta ADD COLUMN IF NOT EXISTS motivo varchar(300);          -- por qué se pausó o retiró
ALTER TABLE ruta ADD COLUMN IF NOT EXISTS estado_desde timestamp(6);
ALTER TABLE ruta ADD COLUMN IF NOT EXISTS frecuencia varchar(5);        -- ALTA (6 por día) / BAJA (3); NULL = automática
ALTER TABLE ruta ADD COLUMN IF NOT EXISTS created_at timestamp(6) DEFAULT now();
DO $$ BEGIN
  ALTER TABLE ruta ADD CONSTRAINT ck_ruta_estado CHECK (estado IN ('ACTIVA', 'PAUSADA', 'RETIRADA'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE ruta ADD CONSTRAINT ck_ruta_frecuencia CHECK (frecuencia IS NULL OR frecuencia IN ('ALTA', 'BAJA'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
CREATE UNIQUE INDEX IF NOT EXISTS uq_ruta_ciudades ON ruta (id_ciudad_origen, id_ciudad_destino);
CREATE UNIQUE INDEX IF NOT EXISTS uq_ciudad_nombre ON ciudad (lower(nombre));

CREATE OR REPLACE FUNCTION transporte.ruta_demandada(p_origen text, p_destino text)
RETURNS boolean LANGUAGE sql IMMUTABLE AS $$
  SELECT 'Lima' IN (p_origen, p_destino)
      OR (p_origen  = ANY (ARRAY['Arequipa','Cusco','Trujillo','Chiclayo','Piura','Ica','Puno','Juliaca','Huancayo'])
      AND p_destino = ANY (ARRAY['Arequipa','Cusco','Trujillo','Chiclayo','Piura','Ica','Puno','Juliaca','Huancayo']))
$$;

CREATE OR REPLACE FUNCTION transporte.generar_viajes_dia(p_ruta bigint, p_fecha date)
RETURNS integer LANGUAGE plpgsql AS $$
DECLARE
  v_ids      bigint[];
  v_pasajero bigint;
BEGIN
  -- Solo fechas vendibles (desde hoy hasta 3 meses después)
  IF p_fecha < CURRENT_DATE OR p_fecha > (CURRENT_DATE + INTERVAL '3 months')::date THEN
    RETURN 0;
  END IF;

  -- Evita que dos consultas simultáneas generen la misma ruta y fecha
  PERFORM pg_advisory_xact_lock(p_ruta::int, p_fecha - DATE '2000-01-01');
  IF EXISTS (SELECT 1 FROM transporte.viaje
              WHERE id_ruta = p_ruta AND fecha_salida >= p_fecha AND fecha_salida < p_fecha + 1) THEN
    RETURN 0;
  END IF;

  WITH nuevos AS (
    INSERT INTO transporte.viaje (id_ruta, id_bus, fecha_salida, fecha_llegada, estado, precio_base,
                                  id_terminal_salida, id_terminal_llegada)
    SELECT r.id_ruta, b.id_bus, p_fecha + h.hora, p_fecha + h.hora + COALESCE(r.duracion_estimada, INTERVAL '14 hours'),
           'PROGRAMADO', s.tarifa, r.id_terminal_origen, r.id_terminal_destino
    FROM transporte.ruta r
    JOIN transporte.ciudad co ON co.id_ciudad = r.id_ciudad_origen
    JOIN transporte.ciudad cd ON cd.id_ciudad = r.id_ciudad_destino
    -- Frecuencia elegida en el panel (ALTA / BAJA) o, si no hay, la automática por ciudades
    CROSS JOIN LATERAL (SELECT COALESCE(r.frecuencia = 'ALTA', transporte.ruta_demandada(co.nombre, cd.nombre)) AS demandada) dm
    CROSS JOIN LATERAL (
      SELECT COALESCE(MAX(t.salidas_extra), 0) AS extra
      FROM transporte.temporada t WHERE p_fecha BETWEEN t.fecha_inicio AND t.fecha_fin
    ) tp
    JOIN (VALUES
      -- grupo, orden dentro del grupo, hora, número de horario (para rotar el servicio)
      ('DEMANDADA', 1, TIME '05:00', 0), ('DEMANDADA', 2, TIME '08:30', 1), ('DEMANDADA', 3, TIME '12:00', 2),
      ('DEMANDADA', 4, TIME '15:30', 3), ('DEMANDADA', 5, TIME '19:00', 4), ('DEMANDADA', 6, TIME '23:30', 5),
      ('TEMPORADA', 1, TIME '02:00', 8), ('TEMPORADA', 2, TIME '21:30', 7),
      ('BAJA', 1, TIME '07:00', 0), ('BAJA', 2, TIME '14:00', 2), ('BAJA', 3, TIME '21:00', 4)
    ) AS h(grupo, orden, hora, slot)
      ON (dm.demandada AND h.grupo = 'DEMANDADA')
      OR (dm.demandada AND h.grupo = 'TEMPORADA' AND h.orden <= tp.extra)
      OR (NOT dm.demandada AND h.grupo = 'BAJA')
    JOIN (VALUES
      (0, 'Cruzero Suite', 180), (1, 'Cruzero Evolution', 140), (2, 'Cruzero Plus', 100),
      (3, 'Confort Suite', 200), (4, 'Ica Line Express', 60), (5, 'Confort', 120)
    ) AS s(idx, servicio, tarifa) ON s.idx = (h.slot + r.id_ruta) % 6
    JOIN LATERAL (
      SELECT b2.id_bus FROM transporte.bus b2 WHERE b2.modelo = s.servicio ORDER BY b2.id_bus
      OFFSET ((r.id_ruta * 7 + (p_fecha - DATE '2000-01-01') + h.slot) % 10) LIMIT 1
    ) b ON TRUE
    WHERE r.id_ruta = p_ruta AND r.estado = 'ACTIVA' -- las rutas pausadas o retiradas no generan salidas
    RETURNING id_viaje
  )
  SELECT array_agg(id_viaje) INTO v_ids FROM nuevos;

  IF v_ids IS NULL THEN
    RETURN 0;
  END IF;

  -- Pasajero de demostración dueño de los asientos ocupados al azar
  SELECT id_pasajero INTO v_pasajero FROM transporte.pasajero WHERE dni = '00000000' LIMIT 1;
  IF v_pasajero IS NULL THEN
    INSERT INTO transporte.pasajero (nombres, apellidos, dni)
    VALUES ('Pasajero', 'Demostración', '00000000') RETURNING id_pasajero INTO v_pasajero;
  END IF;

  INSERT INTO transporte.boleto (id_viaje, id_pasajero, id_asiento, codigo_boleto, precio, estado)
  SELECT v.id_viaje, v_pasajero, a.id_asiento, 'DEMO-' || v.id_viaje || '-' || a.numero, v.precio_base, 'PAGADO'
  FROM transporte.viaje v
  JOIN LATERAL (
    SELECT a2.id_asiento, a2.numero FROM transporte.asiento a2
    WHERE a2.id_bus = v.id_bus
    ORDER BY random()
    LIMIT (6 + floor(random() * 10))::int
  ) a ON TRUE
  WHERE v.id_viaje = ANY (v_ids);

  RETURN array_length(v_ids, 1);
END;
$$;

-- Genera por nombre de ciudades (lo usa el backend al buscar).
CREATE OR REPLACE FUNCTION transporte.generar_viajes(p_origen text, p_destino text, p_fecha date)
RETURNS integer LANGUAGE sql AS $$
  SELECT COALESCE(SUM(transporte.generar_viajes_dia(r.id_ruta, p_fecha)), 0)::int
  FROM transporte.ruta r
  JOIN transporte.ciudad co ON co.id_ciudad = r.id_ciudad_origen
  JOIN transporte.ciudad cd ON cd.id_ciudad = r.id_ciudad_destino
  WHERE co.nombre = p_origen AND cd.nombre = p_destino
$$;

-- Carga inicial: 14 días de las rutas demandadas (para el panel de administración).
-- Si ya existen salidas para una ruta y fecha, no se duplican.
SELECT COUNT(transporte.generar_viajes_dia(r.id_ruta, CURRENT_DATE + d.n)) AS rutas_dia_revisadas
FROM transporte.ruta r
JOIN transporte.ciudad co ON co.id_ciudad = r.id_ciudad_origen
JOIN transporte.ciudad cd ON cd.id_ciudad = r.id_ciudad_destino
CROSS JOIN generate_series(0, 13) AS d(n)
WHERE r.estado = 'ACTIVA' AND COALESCE(r.frecuencia = 'ALTA', transporte.ruta_demandada(co.nombre, cd.nombre));

-- ---------------------------------------------------------------------
-- Cuentas de clientes (demo): usuario y contraseña para ver "Mis viajes".
-- La contraseña se guarda cifrada (scrypt con sal aleatoria), nunca en texto.
-- La cuenta se une al pasajero por su documento: sus reservas son las de ese pasajero.
-- El administrador puede editar nombre y contacto, bloquear y restablecer la clave.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS usuario_cliente (
  id_usuario     bigserial    PRIMARY KEY,
  usuario        varchar(30)  NOT NULL UNIQUE CHECK (usuario ~ '^[a-z0-9._-]{4,30}$'),
  clave_hash     varchar(200) NOT NULL,
  nombre         varchar(100) NOT NULL,
  id_pasajero    bigint       NOT NULL UNIQUE REFERENCES pasajero (id_pasajero) ON DELETE CASCADE,
  celular        varchar(9)   CHECK (celular ~ '^9[0-9]{8}$'),
  correo         varchar(120),
  estado         varchar(20)  NOT NULL DEFAULT 'ACTIVO' CHECK (estado IN ('ACTIVO', 'BLOQUEADO')),
  created_at     timestamp(6) NOT NULL DEFAULT now(),
  updated_at     timestamp(6),
  ultimo_acceso  timestamp(6),
  CHECK (celular IS NOT NULL OR correo IS NOT NULL)
);
