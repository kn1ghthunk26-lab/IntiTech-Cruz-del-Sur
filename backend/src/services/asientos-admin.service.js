// Panel de administrador: mapa de asientos de una salida, vaciar asientos
// (devoluciones) y cambio de fecha de una reserva. Todo es de demostración:
// no se devuelve ni se cobra dinero real.
import { pool, query } from '../config/db.js'
import { http } from '../utils/http.js'

const DNI_DEMO = '00000000' // dueño de los asientos ocupados al azar

// Reserva que sigue ocupando el asiento
const RESERVA_VIGENTE = `(re.estado = 'CONFIRMADA' OR (re.estado = 'ACTIVA' AND re.fecha_expiracion > now()))`

// Llena (una sola vez) las salidas que ya partieron, dejando 1 a 3 asientos libres.
export async function completarSalidasPasadas() {
  await query('SELECT transporte.completar_salidas_pasadas()')
}

async function datosViaje(cliente, idViaje, bloquear = false) {
  const r = await cliente.query(
    `SELECT v.id_viaje AS id, v.id_ruta, co.nombre AS origen, cd.nombre AS destino, b.modelo AS servicio, b.placa,
            b.capacidad, v.fecha_salida AS salida, v.estado,
            (v.fecha_salida <= now() OR v.estado IN ('EN_RUTA', 'FINALIZADO')) AS ya_salio
       FROM transporte.viaje v
       JOIN transporte.ruta r    ON r.id_ruta = v.id_ruta
       JOIN transporte.ciudad co ON co.id_ciudad = r.id_ciudad_origen
       JOIN transporte.ciudad cd ON cd.id_ciudad = r.id_ciudad_destino
       JOIN transporte.bus b     ON b.id_bus = v.id_bus
      WHERE v.id_viaje = $1
      ${bloquear ? 'FOR UPDATE OF v' : ''}`,
    [idViaje]
  )
  if (r.rowCount === 0) throw http(404, 'Salida no encontrada.')
  return r.rows[0]
}

// Mapa de asientos con quién ocupa cada uno.
export async function asientosDeViaje(idViaje) {
  await completarSalidasPasadas()
  const viaje = await datosViaje(pool, idViaje)
  const r = await query(
    `SELECT a.numero, a.piso, a.tipo,
            bo.id_boleto, bo.codigo_boleto, pb.dni AS boleto_dni, pb.nombres || ' ' || pb.apellidos AS boleto_nombre,
            re.id_reserva, re.estado AS reserva_estado, re.id_orden,
            pr.dni AS reserva_dni, pr.nombres || ' ' || pr.apellidos AS reserva_nombre,
            pr.telefono, pr.correo,
            o.codigo AS boleta, o.numero_reserva, o.payment_status, o.payment_method
       FROM transporte.viaje v
       JOIN transporte.asiento a ON a.id_bus = v.id_bus
       LEFT JOIN transporte.boleto bo
              ON bo.id_viaje = v.id_viaje AND bo.id_asiento = a.id_asiento AND bo.estado IN ('PAGADO', 'USADO')
       LEFT JOIN transporte.pasajero pb ON pb.id_pasajero = bo.id_pasajero
       LEFT JOIN transporte.reserva re
              ON re.id_viaje = v.id_viaje AND re.id_asiento = a.id_asiento AND ${RESERVA_VIGENTE}
       LEFT JOIN transporte.pasajero pr ON pr.id_pasajero = re.id_pasajero
       LEFT JOIN transporte.orden_pago o ON o.id_orden = re.id_orden
      WHERE v.id_viaje = $1
      ORDER BY a.numero`,
    [idViaje]
  )
  const asientos = r.rows.map((f) => {
    let ocupante = null
    if (f.id_boleto) {
      const demo = f.boleto_dni?.trim() === DNI_DEMO
      ocupante = {
        tipo: demo ? 'DEMO' : 'BOLETO',
        nombre: demo ? 'Pasajero de demostración' : f.boleto_nombre,
        documento: demo ? null : f.boleto_dni?.trim(),
        codigo: f.codigo_boleto,
      }
    } else if (f.id_reserva) {
      ocupante = {
        tipo: 'RESERVA',
        nombre: f.reserva_nombre,
        documento: f.reserva_dni?.trim(),
        celular: f.telefono || null,
        correo: f.correo || null,
        reserva: f.numero_reserva || `RES-${f.id_reserva}`,
        boleta: f.boleta || null,
        estadoPago: f.payment_status || 'SIN PAGO',
        metodo: f.payment_method || null,
        estadoReserva: f.reserva_estado,
      }
    }
    return { numero: f.numero, piso: f.piso, tipo: f.tipo, ocupado: Boolean(ocupante), ocupante }
  })
  const ocupados = asientos.filter((a) => a.ocupado).length
  return { viaje: { ...viaje, ocupados, libres: asientos.length - ocupados }, asientos }
}

async function enTransaccion(fn) {
  const cliente = await pool.connect()
  try {
    await cliente.query('BEGIN')
    const resultado = await fn(cliente)
    await cliente.query('COMMIT')
    return resultado
  } catch (err) {
    await cliente.query('ROLLBACK').catch(() => {})
    if (err.code === '23505') throw http(409, 'Ese asiento acaba de ocuparse. Vuelve a intentarlo.')
    throw err
  } finally {
    cliente.release()
  }
}

// Reserva vigente (y su orden de pago) en un asiento, bloqueada para cambiarla.
async function reservaEnAsiento(cliente, idViaje, numero) {
  const r = await cliente.query(
    `SELECT re.id_reserva, re.id_orden, re.id_pasajero, re.estado
       FROM transporte.reserva re
       JOIN transporte.viaje v   ON v.id_viaje = re.id_viaje
       JOIN transporte.asiento a ON a.id_asiento = re.id_asiento AND a.id_bus = v.id_bus
      WHERE re.id_viaje = $1 AND a.numero = $2 AND ${RESERVA_VIGENTE}
      FOR UPDATE OF re`,
    [idViaje, numero]
  )
  return r.rows[0] || null
}

/**
 * Vacía un asiento.
 *  - Asiento de demostración o boleto: el boleto pasa a CANCELADO.
 *  - Reserva de cliente: la reserva pasa a CANCELADA. Con devolucion = true se
 *    cancela toda la reserva (todos sus asientos) y el pago queda CANCELADO.
 */
export async function vaciarAsiento(idViaje, numero, { devolucion, admin }) {
  return enTransaccion(async (cliente) => {
    await datosViaje(cliente, idViaje, true)

    const bo = await cliente.query(
      `UPDATE transporte.boleto bo SET estado = 'CANCELADO'
         FROM transporte.viaje v, transporte.asiento a
        WHERE bo.id_viaje = $1 AND v.id_viaje = bo.id_viaje AND a.id_asiento = bo.id_asiento
          AND a.id_bus = v.id_bus AND a.numero = $2 AND bo.estado IN ('PAGADO', 'USADO')
        RETURNING bo.codigo_boleto`,
      [idViaje, numero]
    )
    if (bo.rowCount) return { liberados: [numero], tipo: 'BOLETO' }

    const re = await reservaEnAsiento(cliente, idViaje, numero)
    if (!re) throw http(409, `El asiento ${numero} ya está libre.`)

    // Devolución: todos los asientos de la reserva (los de su orden de pago o,
    // si aún no pagó, los que el mismo pasajero tiene sin pagar en esta salida)
    let filtro = 're.id_reserva = $1'
    let valores = [re.id_reserva]
    if (devolucion && re.id_orden) {
      filtro = 're.id_orden = $1'
      valores = [re.id_orden]
    } else if (devolucion) {
      filtro = 're.id_viaje = $1 AND re.id_pasajero = $2 AND re.id_orden IS NULL'
      valores = [idViaje, re.id_pasajero]
    }
    const canceladas = await cliente.query(
      `UPDATE transporte.reserva re SET estado = 'CANCELADA'
         FROM transporte.asiento a
        WHERE a.id_asiento = re.id_asiento AND ${RESERVA_VIGENTE} AND ${filtro}
        RETURNING a.numero`,
      valores
    )

    // Si la orden de pago se quedó sin asientos, el pago pasa a CANCELADO.
    if (re.id_orden) {
      await cliente.query(
        `UPDATE transporte.orden_pago o
            SET payment_status = 'CANCELADO', reviewed_at = now(), reviewed_by = $2, review_note = $3
          WHERE o.id_orden = $1 AND o.payment_status <> 'CANCELADO'
            AND NOT EXISTS (SELECT 1 FROM transporte.reserva re
                             WHERE re.id_orden = o.id_orden AND ${RESERVA_VIGENTE})`,
        [re.id_orden, admin, devolucion ? 'Devolución registrada por el administrador (simulada)' : 'Asientos liberados por el administrador']
      )
    }
    return { liberados: canceladas.rows.map((f) => f.numero).sort((a, b) => a - b), tipo: 'RESERVA', devolucion: Boolean(devolucion) }
  })
}

/**
 * Cambio de fecha: mueve toda la reserva (todos sus asientos) a otra salida de
 * la misma ruta que aún no partió. Se intenta conservar los mismos números de asiento.
 * El monto no cambia (demostración).
 */
export async function cambiarFecha(idViaje, numero, nuevoViajeId, { admin }) {
  if (String(nuevoViajeId) === String(idViaje)) throw http(400, 'Elige una salida distinta a la actual.')
  return enTransaccion(async (cliente) => {
    const actual = await datosViaje(cliente, idViaje)
    const re = await reservaEnAsiento(cliente, idViaje, numero)
    if (!re) throw http(409, 'Solo se puede cambiar la fecha de una reserva de cliente.')

    const nuevo = await datosViaje(cliente, nuevoViajeId, true)
    if (String(nuevo.id_ruta) !== String(actual.id_ruta)) throw http(400, 'La nueva salida debe ser de la misma ruta.')
    if (nuevo.ya_salio) throw http(400, 'La nueva salida ya partió. Elige una salida futura.')

    // Asientos de la reserva: los de su orden de pago o, si aún no pagó,
    // los que el mismo pasajero tiene sin pagar en esta salida
    const grupo = await cliente.query(
      `SELECT re.id_reserva, re.estado, a.numero
         FROM transporte.reserva re
         JOIN transporte.asiento a ON a.id_asiento = re.id_asiento
        WHERE ${re.id_orden ? 're.id_orden = $1' : 're.id_viaje = $1 AND re.id_pasajero = $2 AND re.id_orden IS NULL'}
          AND ${RESERVA_VIGENTE}
        ORDER BY a.numero
        FOR UPDATE OF re`,
      re.id_orden ? [re.id_orden] : [idViaje, re.id_pasajero]
    )
    const numeros = grupo.rows.map((f) => f.numero)

    // Asientos libres de la nueva salida sin historial de reserva (primero los mismos números)
    const libres = await cliente.query(
      `SELECT a.id_asiento, a.numero
         FROM transporte.viaje v
         JOIN transporte.asiento a ON a.id_bus = v.id_bus
        WHERE v.id_viaje = $1
          AND NOT EXISTS (SELECT 1 FROM transporte.boleto bo
                           WHERE bo.id_viaje = v.id_viaje AND bo.id_asiento = a.id_asiento
                             AND bo.estado IN ('PAGADO', 'USADO'))
          AND NOT EXISTS (SELECT 1 FROM transporte.reserva re
                           WHERE re.id_viaje = v.id_viaje AND re.id_asiento = a.id_asiento)
        ORDER BY (a.numero = ANY($2::int[])) DESC, a.numero`,
      [nuevoViajeId, numeros]
    )
    if (libres.rowCount < grupo.rowCount)
      throw http(409, `La nueva salida no tiene ${grupo.rowCount} asiento(s) libre(s).`)

    // Mismo número si está libre; si no, el siguiente libre
    const disponibles = [...libres.rows]
    const asignados = grupo.rows.map((f) => {
      const i = disponibles.findIndex((l) => l.numero === f.numero)
      const elegido = disponibles.splice(i >= 0 ? i : 0, 1)[0]
      return { ...f, nuevo: elegido }
    })

    for (const a of asignados) {
      await cliente.query(
        `UPDATE transporte.reserva
            SET id_viaje = $2, id_asiento = $3,
                fecha_expiracion = CASE WHEN estado = 'ACTIVA' THEN $4::timestamp ELSE fecha_expiracion END
          WHERE id_reserva = $1`,
        [a.id_reserva, nuevoViajeId, a.nuevo.id_asiento, nuevo.salida]
      )
    }

    const nuevosNumeros = asignados.map((a) => a.nuevo.numero).sort((x, y) => x - y)
    if (re.id_orden) {
      await cliente.query(
        `UPDATE transporte.orden_pago
            SET id_viaje = $2, asientos = $3::int[], reviewed_at = now(), reviewed_by = $4, review_note = $5
          WHERE id_orden = $1`,
        [re.id_orden, nuevoViajeId, nuevosNumeros, admin, `Cambio de fecha (simulado) desde la salida ${idViaje}`]
      )
    }
    return { viajeId: nuevo.id, salida: nuevo.salida, antes: numeros, asientos: nuevosNumeros }
  })
}

// Busca una reserva por su n.º (RES-…) o n.º de boleta (B001-…) para abrirla en el mapa.
export async function ubicarReserva(codigo) {
  const r = await query(
    `SELECT v.id_viaje AS "viajeId", to_char(v.fecha_salida, 'YYYY-MM-DD') AS fecha,
            co.nombre AS origen, cd.nombre AS destino,
            COALESCE(array_agg(a.numero ORDER BY a.numero) FILTER (WHERE a.numero IS NOT NULL), '{}') AS asientos
       FROM (
         -- Un n.º de reserva puede repetirse si el asiento se volvió a reservar tras una
         -- devolución (se reutiliza la fila): se toma la orden más reciente.
         (SELECT o.id_orden, NULL::bigint AS id_reserva, o.id_viaje FROM transporte.orden_pago o
           WHERE upper(o.codigo) = $1 OR upper(o.numero_reserva) = $1
           ORDER BY o.id_orden DESC
           LIMIT 1)
         UNION ALL
         SELECT re.id_orden, re.id_reserva, re.id_viaje FROM transporte.reserva re
          WHERE 'RES-' || re.id_reserva = $1
            AND NOT EXISTS (SELECT 1 FROM transporte.orden_pago o WHERE upper(o.numero_reserva) = $1)
         LIMIT 1
       ) x
       JOIN transporte.viaje v   ON v.id_viaje = x.id_viaje
       JOIN transporte.ruta ru   ON ru.id_ruta = v.id_ruta
       JOIN transporte.ciudad co ON co.id_ciudad = ru.id_ciudad_origen
       JOIN transporte.ciudad cd ON cd.id_ciudad = ru.id_ciudad_destino
       LEFT JOIN transporte.reserva re
              ON re.id_viaje = v.id_viaje AND ${RESERVA_VIGENTE}
             AND ((x.id_orden IS NOT NULL AND re.id_orden = x.id_orden) OR re.id_reserva = x.id_reserva)
       LEFT JOIN transporte.asiento a ON a.id_asiento = re.id_asiento
      GROUP BY v.id_viaje, v.fecha_salida, co.nombre, cd.nombre`,
    [codigo]
  )
  if (r.rowCount === 0) throw http(404, `No se encontró la reserva o boleta ${codigo}.`)
  return r.rows[0]
}
