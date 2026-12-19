import { query } from '../config/db.js'

// Un asiento está ocupado si tiene boleto pagado/usado, una reserva activa sin vencer
// o una reserva confirmada (pagada).
const OCUPADO = `(
  EXISTS (SELECT 1 FROM transporte.boleto bo
           WHERE bo.id_viaje = v.id_viaje AND bo.id_asiento = a.id_asiento
             AND bo.estado IN ('PAGADO', 'USADO'))
  OR EXISTS (SELECT 1 FROM transporte.reserva re
              WHERE re.id_viaje = v.id_viaje AND re.id_asiento = a.id_asiento
                AND (re.estado = 'CONFIRMADA'
                     OR (re.estado = 'ACTIVA' AND re.fecha_expiracion > now())))
)`

export async function buscarViajes({ origen, destino, fecha }) {
  // Crea (una sola vez) las salidas de esa ruta y fecha si aún no existen
  await query('SELECT transporte.generar_viajes($1, $2, $3::date)', [origen, destino, fecha])
  const r = await query(
    `SELECT v.id_viaje AS id,
            co.nombre AS origen, cd.nombre AS destino,
            b.modelo AS servicio,
            v.fecha_salida AS salida, v.fecha_llegada AS llegada,
            v.precio_base AS precio,
            b.capacidad,
            (v.fecha_salida > now()) AS vendible,
            b.capacidad - (SELECT COUNT(*) FROM transporte.asiento a
                            WHERE a.id_bus = v.id_bus AND ${OCUPADO})::int AS asientos_libres
       FROM transporte.viaje v
       JOIN transporte.ruta r    ON r.id_ruta = v.id_ruta
       JOIN transporte.ciudad co ON co.id_ciudad = r.id_ciudad_origen
       JOIN transporte.ciudad cd ON cd.id_ciudad = r.id_ciudad_destino
       JOIN transporte.bus b     ON b.id_bus = v.id_bus
      WHERE co.nombre = $1 AND cd.nombre = $2
        AND v.fecha_salida >= $3::date AND v.fecha_salida < $3::date + 1
        AND v.estado = 'PROGRAMADO'
      ORDER BY v.fecha_salida`,
    [origen, destino, fecha]
  )
  return r.rows
}

export async function asientosDeViaje(idViaje) {
  const viaje = await query(
    `SELECT v.id_viaje AS id, b.modelo AS servicio, b.capacidad,
            v.fecha_salida AS salida,
            (v.fecha_salida > now() AND ru.estado = 'ACTIVA' AND v.estado <> 'CANCELADO') AS vendible,
            (v.fecha_salida <= now()) AS ya_salio, ru.estado AS ruta_estado, ru.motivo AS ruta_motivo
       FROM transporte.viaje v
       JOIN transporte.bus b   ON b.id_bus = v.id_bus
       JOIN transporte.ruta ru ON ru.id_ruta = v.id_ruta
      WHERE v.id_viaje = $1`,
    [idViaje]
  )
  if (viaje.rowCount === 0) return null

  const asientos = await query(
    `SELECT a.numero, a.piso, a.tipo, ${OCUPADO} AS ocupado
       FROM transporte.viaje v
       JOIN transporte.asiento a ON a.id_bus = v.id_bus
      WHERE v.id_viaje = $1
      ORDER BY a.numero`,
    [idViaje]
  )
  return { ...viaje.rows[0], asientos: asientos.rows }
}
