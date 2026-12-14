import { pool } from '../config/db.js'

const MINUTOS = 30 // las simulaciones vencen y liberan el asiento solas
const fallo = (status, mensaje) => Object.assign(new Error(mensaje), { status })

export async function reservarAsientos(idViaje, { asientos, pasajero }) {
  const cx = await pool.connect()
  try {
    await cx.query('BEGIN')

    // FOR UPDATE: una sola reserva a la vez por viaje
    const v = await cx.query(
      `SELECT id_bus, estado, fecha_salida > now() AS vigente
         FROM transporte.viaje WHERE id_viaje = $1 FOR UPDATE`,
      [idViaje]
    )
    if (v.rowCount === 0) throw fallo(404, 'Viaje no encontrado')
    if (v.rows[0].estado !== 'PROGRAMADO' || !v.rows[0].vigente)
      throw fallo(409, 'Ese viaje ya no admite reservas.')

    const a = await cx.query(
      `SELECT id_asiento, numero FROM transporte.asiento
        WHERE id_bus = $1 AND numero = ANY($2::int[])`,
      [v.rows[0].id_bus, asientos]
    )
    if (a.rowCount !== asientos.length) throw fallo(400, 'Alg\u00fan asiento no existe en este bus.')
    const ids = a.rows.map((r) => r.id_asiento)

    const vendidos = await cx.query(
      `SELECT 1 FROM transporte.boleto
        WHERE id_viaje = $1 AND id_asiento = ANY($2::bigint[]) AND estado IN ('PAGADO','USADO')`,
      [idViaje, ids]
    )
    if (vendidos.rowCount > 0) throw fallo(409, 'Uno de los asientos ya fue tomado. Elige otro.')

    // Se limpian reservas vencidas de esos asientos para que no bloqueen
    await cx.query(
      `DELETE FROM transporte.reserva
        WHERE id_viaje = $1 AND id_asiento = ANY($2::bigint[])
          AND (estado IN ('EXPIRADA','CANCELADA') OR (estado = 'ACTIVA' AND fecha_expiracion <= now()))`,
      [idViaje, ids]
    )

    // Si el DNI ya existe se reutiliza esa fila sin modificarla
    const p = await cx.query(
      `INSERT INTO transporte.pasajero (nombres, apellidos, dni, correo)
       VALUES ($1, $2, $3, 'simulacion@demo.invalid')
       ON CONFLICT (dni) DO UPDATE SET dni = EXCLUDED.dni
       RETURNING id_pasajero`,
      [pasajero.nombres, pasajero.apellidos, pasajero.dni]
    )

    const r = await cx.query(
      `INSERT INTO transporte.reserva (id_viaje, id_pasajero, id_asiento, fecha_expiracion)
       SELECT $1::bigint, $2::bigint, x, now() + make_interval(mins => $4::int)
         FROM unnest($3::bigint[]) AS x
       RETURNING id_reserva, fecha_expiracion`,
      [idViaje, p.rows[0].id_pasajero, ids, MINUTOS]
    )
    await cx.query('COMMIT')

    return {
      codigo: 'SIM-' + String(r.rows[0].id_reserva).padStart(6, '0'),
      asientos: [...asientos].sort((x, y) => x - y),
      expira: r.rows[0].fecha_expiracion,
      minutos: MINUTOS,
    }
  } catch (e) {
    await cx.query('ROLLBACK').catch(() => {})
    if (e.code === '23505') throw fallo(409, 'Uno de los asientos ya fue tomado. Elige otro.')
    throw e
  } finally {
    cx.release()
  }
}