import { pool } from '../config/db.js'
import { http } from '../utils/http.js'
import { calcularMontoCentimos } from '../microservicios/pagos/monto.js'
import { pasajeroConContacto, crearCuentaEn } from './cuentas.service.js'

// Guarda una RESERVA SIMULADA (estado ACTIVA) para que el asiento aparezca ocupado en el mapa.
// No cobra nada: el pago (simulado) se registra después en /api/pagos.
// La reserva vale hasta la hora de salida del viaje. Pasada la salida ya no se puede reservar.
export async function crearReservaSimulada({ viajeId, asientos, pasajero, cuenta, reemplazar }) {
  const cliente = await pool.connect()
  try {
    await cliente.query('BEGIN')

    const viaje = await cliente.query(
      `SELECT v.id_bus, v.fecha_salida, v.precio_base, (v.fecha_salida > now()) AS vendible,
              ru.estado AS ruta_estado, ru.motivo AS ruta_motivo
         FROM transporte.viaje v
         JOIN transporte.ruta ru ON ru.id_ruta = v.id_ruta
        WHERE v.id_viaje = $1 AND v.estado = 'PROGRAMADO'
          FOR SHARE OF v`,
      [viajeId]
    )
    if (viaje.rowCount === 0) throw http(404, 'Viaje no encontrado')
    const { id_bus: idBus, fecha_salida: salida, precio_base: precio, vendible, ruta_estado: rutaEstado, ruta_motivo: motivo } = viaje.rows[0]
    // Ruta pausada o retirada desde el panel: no se vende
    if (rutaEstado === 'PAUSADA') throw http(409, `Esta ruta está pausada temporalmente${motivo ? ': ' + motivo : ''}. No se puede reservar.`)
    if (rutaEstado !== 'ACTIVA') throw http(409, 'Esta ruta ya no está disponible. No se puede reservar.')
    if (!vendible) throw http(409, 'La venta de este viaje ya cerró: el bus ya salió. Elige otra salida.')

    const lista = await cliente.query(
      'SELECT id_asiento, numero FROM transporte.asiento WHERE id_bus = $1 AND numero = ANY($2::int[])',
      [idBus, asientos]
    )
    if (lista.rowCount !== asientos.length) throw http(400, 'Alguno de los asientos no existe en este bus.')
    const idDe = new Map(lista.rows.map((a) => [a.numero, a.id_asiento]))

    // Pasajero (por documento) con su contacto: celular y/o correo
    const idPasajero = await pasajeroConContacto(cliente, pasajero)

    // Cuenta de usuario opcional (para ver "Mis viajes" en Pasajero frecuente)
    const cuentaCreada = cuenta
      ? await crearCuentaEn(cliente, { idPasajero, nombre: pasajero.nombre, ...cuenta, celular: pasajero.celular, correo: pasajero.correo })
      : null

    // Reservas anteriores de esta misma simulación (el usuario cambió de asientos).
    // Solo se liberan las que aún no tienen un pago registrado.
    if (reemplazar.length) {
      await cliente.query(
        `DELETE FROM transporte.reserva
          WHERE id_reserva = ANY($1::bigint[]) AND id_viaje = $2
            AND id_pasajero = $3 AND estado = 'ACTIVA' AND id_orden IS NULL`,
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
      // Si el asiento tuvo una reserva cancelada, rechazada o vencida, se reutiliza la fila.
      const ins = await cliente.query(
        `INSERT INTO transporte.reserva (id_viaje, id_pasajero, id_asiento, fecha_expiracion, estado)
         VALUES ($1, $2, $3, $4, 'ACTIVA')
         ON CONFLICT (id_viaje, id_asiento) DO UPDATE
            SET id_pasajero = EXCLUDED.id_pasajero, fecha_reserva = now(),
                fecha_expiracion = EXCLUDED.fecha_expiracion, estado = 'ACTIVA', id_orden = NULL
          WHERE transporte.reserva.estado IN ('CANCELADA', 'EXPIRADA')
             OR (transporte.reserva.estado = 'ACTIVA' AND transporte.reserva.fecha_expiracion <= now())
         RETURNING id_reserva`,
        [viajeId, idPasajero, idDe.get(numero), salida]
      )
      if (ins.rowCount) {
        ids.push(ins.rows[0].id_reserva)
        continue
      }
      // Ya existía: si es del mismo pasajero y sin pago se acepta (reenvío); si no, está ocupado.
      const previa = await cliente.query(
        'SELECT id_reserva, id_pasajero, estado, id_orden FROM transporte.reserva WHERE id_viaje = $1 AND id_asiento = $2',
        [viajeId, idDe.get(numero)]
      )
      const r = previa.rows[0]
      if (r.id_pasajero === idPasajero && r.estado === 'ACTIVA' && r.id_orden === null) ids.push(r.id_reserva)
      else ocupados.push(numero)
    }
    if (ocupados.length) {
      throw http(409, `Los asientos ${ocupados.join(', ')} ya están ocupados.`, ocupados)
    }

    await cliente.query('COMMIT')
    return {
      codigo: `RES-${ids[0]}`,
      reservas: ids,
      asientos,
      viaje: viajeId,
      vigenteHasta: salida,
      precioUnitario: precio,
      amount_cents: calcularMontoCentimos(precio, asientos.length), // monto calculado en el servidor
      cuenta: cuentaCreada ? cuentaCreada.usuario : null,
    }
  } catch (err) {
    await cliente.query('ROLLBACK').catch(() => {})
    throw err
  } finally {
    cliente.release()
  }
}
