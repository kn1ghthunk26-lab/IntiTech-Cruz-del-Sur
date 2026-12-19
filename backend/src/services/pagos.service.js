import { pool, query } from '../config/db.js'
import { http } from '../utils/http.js'
import { calcularMontoCentimos } from '../microservicios/pagos/monto.js'
import { proveedorDe } from '../microservicios/pagos/proveedores.js'
import { evaluarRiesgo } from '../microservicios/fraude/riesgo.js'

// Registra un PAGO SIMULADO para reservas ya guardadas. No cobra dinero real.
// 1) valida los datos del método (sin datos sensibles), 2) recalcula el monto en el servidor,
// 3) puntúa el riesgo; si es ALTO el pago queda EN_REVISION manual.
export async function registrarPago({ reservas, documento, metodo, pais, datos, ip }) {
  const proveedor = proveedorDe(metodo)
  let detalle
  try {
    detalle = proveedor.validar(datos)
  } catch (err) {
    await registrarIntento({ ip, documento, pais, metodo, resultado: 'ERROR' })
    throw err
  }

  const cliente = await pool.connect()
  try {
    await cliente.query('BEGIN')

    const filas = await cliente.query(
      `SELECT r.id_reserva, r.id_viaje, r.estado, r.id_orden, r.id_pasajero,
              (r.fecha_expiracion > now()) AS vigente, a.numero,
              p.dni, v.precio_base, (v.fecha_salida > now()) AS vendible
         FROM transporte.reserva r
         JOIN transporte.pasajero p ON p.id_pasajero = r.id_pasajero
         JOIN transporte.asiento a  ON a.id_asiento = r.id_asiento
         JOIN transporte.viaje v    ON v.id_viaje = r.id_viaje
        WHERE r.id_reserva = ANY($1::bigint[])
        ORDER BY r.id_reserva
          FOR UPDATE OF r`,
      [reservas]
    )
    // Mismo mensaje si no existe o si el documento no coincide (no se revela nada).
    if (filas.rowCount !== reservas.length || filas.rows.some((f) => f.dni.trim() !== documento))
      throw http(404, 'Reserva no encontrada.')
    const primera = filas.rows[0]
    if (filas.rows.some((f) => f.id_viaje !== primera.id_viaje || f.id_pasajero !== primera.id_pasajero))
      throw http(400, 'Las reservas deben ser del mismo viaje y pasajero.')

    // Reintento del mismo pago (doble clic, recarga): se devuelve la boleta ya emitida.
    const ordenes = new Set(filas.rows.map((f) => f.id_orden))
    if (ordenes.size === 1 && primera.id_orden !== null) {
      await cliente.query('ROLLBACK')
      return { ...(await comprobantePorId(primera.id_orden)), repetido: true }
    }
    if (filas.rows.some((f) => f.id_orden !== null)) throw http(409, 'Alguno de los asientos ya tiene un pago registrado.')
    if (filas.rows.some((f) => f.estado !== 'ACTIVA' || !f.vigente))
      throw http(409, 'La reserva ya no está activa. Vuelve a elegir tus asientos.')
    if (!primera.vendible) throw http(409, 'La venta de este viaje ya cerró: el bus ya salió.')

    const montoCentimos = calcularMontoCentimos(primera.precio_base, filas.rowCount)

    const conteo = await cliente.query(
      `SELECT COUNT(*) FILTER (WHERE client_ip = $1 AND created_at > now() - INTERVAL '10 minutes') AS ip10,
              COUNT(*) FILTER (WHERE (client_ip = $1 OR documento = $2) AND created_at > now() - INTERVAL '1 minute') AS min1
         FROM transporte.intento_pago
        WHERE created_at > now() - INTERVAL '10 minutes'`,
      [ip, documento]
    )
    const riesgo = evaluarRiesgo({
      intentosIp10min: conteo.rows[0].ip10,
      intentosUltimoMinuto: conteo.rows[0].min1,
      pais,
      montoCentimos,
    })

    const resultado = proveedor.procesar()
    const estado = riesgo.requiereRevision ? 'EN_REVISION' : resultado.estado
    const asientos = filas.rows.map((f) => f.numero).sort((a, b) => a - b)

    const orden = await cliente.query(
      `INSERT INTO transporte.orden_pago
         (codigo, numero_reserva, id_viaje, id_pasajero, cantidad_asientos, asientos, amount_cents,
          payment_method, payment_status, payment_reference, payment_provider, payment_detail,
          risk_score, risk_level, risk_reasons, client_ip, client_country, paid_at)
       VALUES ('B001-' || lpad(nextval('transporte.boleta_numero_seq')::text, 6, '0'), $1, $2, $3, $4, $5, $6,
               $7, $8, $9, $10, $11, $12, $13, $14, $15, $16,
               CASE WHEN $8::varchar = 'PAGADO' THEN now() END)
       RETURNING id_orden`,
      [
        `RES-${primera.id_reserva}`, primera.id_viaje, primera.id_pasajero, filas.rowCount, asientos, montoCentimos,
        proveedor.metodo, estado, resultado.referencia, proveedor.proveedor, JSON.stringify(detalle),
        riesgo.score, riesgo.nivel, JSON.stringify(riesgo.motivos), ip, pais,
      ]
    )
    const idOrden = orden.rows[0].id_orden

    await cliente.query(
      `UPDATE transporte.reserva SET id_orden = $1, estado = $2 WHERE id_reserva = ANY($3::bigint[])`,
      [idOrden, estado === 'PAGADO' ? 'CONFIRMADA' : 'ACTIVA', reservas]
    )
    await cliente.query(
      `INSERT INTO transporte.intento_pago (client_ip, documento, client_country, payment_method, amount_cents, risk_score, resultado, id_orden)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [ip, documento, pais, proveedor.metodo, montoCentimos, riesgo.score, estado === 'EN_REVISION' ? 'EN_REVISION' : 'REGISTRADO', idOrden]
    )
    await cliente.query('COMMIT')

    return { ...(await comprobantePorId(idOrden)), instrucciones: resultado.instrucciones }
  } catch (err) {
    await cliente.query('ROLLBACK').catch(() => {})
    if (err.status && err.status < 500) await registrarIntento({ ip, documento, pais, metodo, resultado: 'ERROR' })
    throw err
  } finally {
    cliente.release()
  }
}

async function registrarIntento({ ip, documento, pais, metodo, resultado }) {
  await query(
    `INSERT INTO transporte.intento_pago (client_ip, documento, client_country, payment_method, resultado)
     VALUES ($1, $2, $3, $4, $5)`,
    [ip, documento, pais, metodo, resultado]
  ).catch((e) => console.error('No se pudo registrar el intento de pago:', e.message))
}

const SELECT_COMPROBANTE = `
  SELECT o.id_orden, o.codigo, o.numero_reserva, o.asientos, o.amount_cents, o.currency,
         o.payment_method, o.payment_status, o.payment_reference, o.payment_provider, o.payment_detail,
         o.created_at AS emitido, o.paid_at,
         p.nombres || ' ' || p.apellidos AS pasajero, p.dni AS documento,
         co.nombre AS origen, cd.nombre AS destino, b.modelo AS servicio, b.placa,
         v.fecha_salida AS salida, v.fecha_llegada AS llegada
    FROM transporte.orden_pago o
    JOIN transporte.pasajero p ON p.id_pasajero = o.id_pasajero
    JOIN transporte.viaje v    ON v.id_viaje = o.id_viaje
    JOIN transporte.ruta r     ON r.id_ruta = v.id_ruta
    JOIN transporte.ciudad co  ON co.id_ciudad = r.id_ciudad_origen
    JOIN transporte.ciudad cd  ON cd.id_ciudad = r.id_ciudad_destino
    JOIN transporte.bus b      ON b.id_bus = v.id_bus`

function aComprobante(f) {
  return {
    numero: f.codigo,
    numeroReserva: f.numero_reserva,
    emitido: f.emitido,
    pagadoEn: f.paid_at,
    pasajero: f.pasajero,
    documento: f.documento.trim(),
    origen: f.origen,
    destino: f.destino,
    servicio: f.servicio,
    placa: f.placa,
    salida: f.salida,
    llegada: f.llegada,
    asientos: f.asientos,
    amount_cents: f.amount_cents,
    moneda: f.currency,
    metodo: f.payment_method,
    estado: f.payment_status,
    referencia: f.payment_reference,
    proveedor: f.payment_provider,
    detalle: f.payment_detail,
  }
}

export async function comprobantePorId(idOrden) {
  const r = await query(`${SELECT_COMPROBANTE} WHERE o.id_orden = $1`, [idOrden])
  if (r.rowCount === 0) throw http(404, 'Comprobante no encontrado.')
  return aComprobante(r.rows[0])
}

// Consulta pública de una boleta: requiere el número y el documento del pasajero.
export async function comprobantePublico({ codigo, documento }) {
  const r = await query(`${SELECT_COMPROBANTE} WHERE o.codigo = $1 AND p.dni = $2`, [codigo, documento])
  if (r.rowCount === 0) throw http(404, 'Comprobante no encontrado.')
  return aComprobante(r.rows[0])
}
