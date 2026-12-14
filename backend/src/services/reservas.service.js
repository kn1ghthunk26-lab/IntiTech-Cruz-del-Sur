import { pool } from '../config/db.js'

function http(status, mensaje, detalle) {
  const e = new Error(mensaje)
  e.status = status
  e.detalle = detalle
  return e
}

// Guarda una RESERVA SIMULADA (estado ACTIVA) para que el asiento aparezca ocupado en el mapa.
// No crea boletos ni pagos. La reserva vale hasta la hora de salida del viaje.
export async function crearReservaSimulada({ viajeId, asientos, pasajero, reemplazar }) {
  const cliente = await pool.connect()
  try {
    await cliente.query('BEGIN')

    const viaje = await cliente.query(
      `SELECT v.id_bus, v.fecha_salida
         FROM transporte.viaje v
        WHERE v.id_viaje = $1 AND v.estado = 'PROGRAMADO'
          FOR SHARE`,
      [viajeId]
    )
    if (viaje.rowCount === 0) throw http(404, 'Viaje no encontrado')
    const { id_bus: idBus, fecha_salida: salida } = viaje.rows[0]

    const lista = await cliente.query(
      'SELECT id_asiento, numero FROM transporte.asiento WHERE id_bus = $1 AND numero = ANY($2::int[])',
      [idBus, asientos]
    )
    if (lista.rowCount !== asientos.length) throw http(400, 'Alguno de los asientos no existe en este bus.')
    const idDe = new Map(lista.rows.map((a) => [a.numero, a.id_asiento]))

    const p = await cliente.query(
      `INSERT INTO transporte.pasajero (nombres, apellidos, dni)
       VALUES ($1, $2, $3)
       ON CONFLICT (dni) DO UPDATE SET dni = EXCLUDED.dni
       RETURNING id_pasajero`,
      [pasajero.nombres, pasajero.apellidos, pasajero.documento]
    )
    const idPasajero = p.rows[0].id_pasajero

    // Reservas anteriores de esta misma simulación (el usuario cambió de asientos)
    if (reemplazar.length) {
      await cliente.query(
        `DELETE FROM transporte.reserva
          WHERE id_reserva = ANY($1::bigint[]) AND id_viaje = $2
            AND id_pasajero = $3 AND estado = 'ACTIVA'`,
        [reemplazar, viajeId, idPasajero]
      )
    }

    // Asientos ya vendidos (boletos de la base de demostración)
    const vendidos = await cliente.query(
      `SELECT a.numero
         FROM transporte.boleto bo
         JOIN transporte.asiento a ON a.id_asiento = bo.id_asiento
        WHERE bo.id_viaje = $1 AND bo.estado IN ('PAGADO', 'USADO') AND a.numero = ANY($2::int[])
        ORDER BY a.numero`,
      [viajeId, asientos]
    )
    if (vendidos.rowCount) {
      throw http(409, `Los asientos ${vendidos.rows.map((r) => r.numero).join(', ')} ya están ocupados.`, vendidos.rows.map((r) => r.numero))
    }

    const ids = []
    const ocupados = []
    for (const numero of asientos) {
      const ins = await cliente.query(
        `INSERT INTO transporte.reserva (id_viaje, id_pasajero, id_asiento, fecha_expiracion, estado)
         VALUES ($1, $2, $3, $4, 'ACTIVA')
         ON CONFLICT (id_viaje, id_asiento) DO NOTHING
         RETURNING id_reserva`,
        [viajeId, idPasajero, idDe.get(numero), salida]
      )
      if (ins.rowCount) {
        ids.push(ins.rows[0].id_reserva)
        continue
      }
      // Ya existía: si es del mismo pasajero se acepta (reenvío), si no, está ocupado.
      const previa = await cliente.query(
        'SELECT id_reserva, id_pasajero FROM transporte.reserva WHERE id_viaje = $1 AND id_asiento = $2',
        [viajeId, idDe.get(numero)]
      )
      if (previa.rows[0].id_pasajero === idPasajero) ids.push(previa.rows[0].id_reserva)
      else ocupados.push(numero)
    }
    if (ocupados.length) {
      throw http(409, `Los asientos ${ocupados.join(', ')} ya están ocupados.`, ocupados)
    }

    await cliente.query('COMMIT')
    return { codigo: `RES-${ids[0]}`, reservas: ids, asientos, viaje: viajeId, vigenteHasta: salida }
  } catch (err) {
    await cliente.query('ROLLBACK').catch(() => {})
    throw err
  } finally {
    cliente.release()
  }
}
