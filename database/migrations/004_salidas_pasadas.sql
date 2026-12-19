-- =====================================================================
-- 004 · Salidas que ya partieron: el bus se muestra casi lleno.
-- Se ejecuta después de 003. Se puede volver a ejecutar sin problema.
--
-- Cuando una salida ya partió (su hora pasó o el administrador marcó
-- «Salió» / «Llegó»), se ocupan con boletos de demostración todos los
-- asientos libres menos 1 a 3 al azar. Se hace UNA sola vez por salida
-- (tabla salida_completada): si luego el administrador vacía asientos,
-- no se vuelven a llenar.
-- =====================================================================
SET search_path TO transporte, public;

CREATE TABLE IF NOT EXISTS salida_completada (
  id_viaje   int8 PRIMARY KEY REFERENCES viaje (id_viaje) ON DELETE CASCADE,
  libres     int4 NOT NULL,          -- asientos que se dejaron libres (1 a 3)
  created_at timestamp(6) NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_viaje_salida ON viaje (fecha_salida);

CREATE OR REPLACE FUNCTION transporte.completar_salidas_pasadas()
RETURNS integer LANGUAGE plpgsql AS $$
DECLARE
  v_pasajero bigint;
  v_total    integer;
BEGIN
  -- Una sola ejecución a la vez (si dos pantallas lo piden juntas)
  IF NOT pg_try_advisory_xact_lock(4004) THEN
    RETURN 0;
  END IF;

  SELECT id_pasajero INTO v_pasajero FROM transporte.pasajero WHERE dni = '00000000' LIMIT 1;
  IF v_pasajero IS NULL THEN
    INSERT INTO transporte.pasajero (nombres, apellidos, dni)
    VALUES ('Pasajero', 'Demostración', '00000000') RETURNING id_pasajero INTO v_pasajero;
  END IF;

  -- Salidas que ya partieron y aún no se completaron
  CREATE TEMP TABLE IF NOT EXISTS tmp_salidas (id_viaje int8, id_bus int8, precio numeric, libres int) ON COMMIT DROP;
  TRUNCATE tmp_salidas;
  INSERT INTO tmp_salidas
  SELECT v.id_viaje, v.id_bus, v.precio_base, 1 + floor(random() * 3)::int
    FROM transporte.viaje v
   WHERE (v.fecha_salida <= now() OR v.estado IN ('EN_RUTA', 'FINALIZADO'))
     AND v.estado <> 'CANCELADO' -- salidas anuladas (por ejemplo, de una ruta quitada)
     AND NOT EXISTS (SELECT 1 FROM transporte.salida_completada c WHERE c.id_viaje = v.id_viaje);

  -- Asientos libres de cada salida (sin boleto y sin reserva vigente), en orden al azar;
  -- se ocupan todos menos los primeros 1 a 3.
  INSERT INTO transporte.boleto (id_viaje, id_pasajero, id_asiento, codigo_boleto, precio, estado)
  SELECT l.id_viaje, v_pasajero, l.id_asiento, 'DEMO-' || l.id_viaje || '-' || l.numero, l.precio, 'PAGADO'
    FROM (
      SELECT s.id_viaje, s.precio, s.libres, a.id_asiento, a.numero,
             row_number() OVER (PARTITION BY s.id_viaje ORDER BY random()) AS orden
        FROM tmp_salidas s
        JOIN transporte.asiento a ON a.id_bus = s.id_bus
       WHERE NOT EXISTS (SELECT 1 FROM transporte.boleto bo
                          WHERE bo.id_viaje = s.id_viaje AND bo.id_asiento = a.id_asiento)
         AND NOT EXISTS (SELECT 1 FROM transporte.reserva re
                          WHERE re.id_viaje = s.id_viaje AND re.id_asiento = a.id_asiento
                            AND (re.estado = 'CONFIRMADA'
                                 OR (re.estado = 'ACTIVA' AND re.fecha_expiracion > now())))
    ) l
   WHERE l.orden > l.libres
  ON CONFLICT DO NOTHING;

  INSERT INTO transporte.salida_completada (id_viaje, libres)
  SELECT id_viaje, libres FROM tmp_salidas
  ON CONFLICT DO NOTHING;

  GET DIAGNOSTICS v_total = ROW_COUNT;
  RETURN v_total;
END;
$$;

-- Completa de una vez las salidas que ya partieron
SELECT transporte.completar_salidas_pasadas() AS salidas_completadas;
