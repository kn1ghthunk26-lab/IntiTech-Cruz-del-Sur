import { pool, query } from '../config/db.js'
import { http } from '../utils/http.js'
import { ESTADOS_SOLICITUD } from './solicitudes.service.js'

// Asientos ocupados de un viaje "v": boletos vendidos + reservas activas o confirmadas.
const OCUPADOS = `(
  (SELECT COUNT(*) FROM transporte.boleto bo
    WHERE bo.id_viaje = v.id_viaje AND bo.estado IN ('PAGADO', 'USADO'))
  + (SELECT COUNT(*) FROM transporte.reserva re
      WHERE re.id_viaje = v.id_viaje
        AND (re.estado = 'CONFIRMADA' OR (re.estado = 'ACTIVA' AND re.fecha_expiracion > now())))
)::int`

export async function resumen() {
  const r = await query(
    `SELECT
       (SELECT COUNT(*) FROM transporte.viaje WHERE fecha_salida::date = CURRENT_DATE) AS viajes_hoy,
       (SELECT COUNT(*) FROM transporte.viaje v JOIN transporte.bus b ON b.id_bus = v.id_bus
         WHERE v.fecha_salida::date = CURRENT_DATE AND ${OCUPADOS} >= b.capacidad) AS llenos_hoy,
       (SELECT COUNT(*) FROM transporte.viaje WHERE estado = 'EN_RUTA') AS en_ruta,
       (SELECT COUNT(*) FROM transporte.viaje WHERE estado = 'DEMORADO') AS demorados,
       (SELECT COUNT(*) FROM transporte.orden_pago WHERE payment_status = 'PENDIENTE') AS pagos_pendientes,
       (SELECT COUNT(*) FROM transporte.orden_pago WHERE payment_status = 'EN_REVISION') AS pagos_en_revision,
       (SELECT COALESCE(SUM(amount_cents), 0) FROM transporte.orden_pago WHERE payment_status = 'PAGADO') AS pagado_cents,
       (SELECT COUNT(*) FROM transporte.reserva WHERE estado IN ('ACTIVA', 'CONFIRMADA') AND fecha_reserva::date = CURRENT_DATE) AS reservas_hoy,
       (SELECT COUNT(*) FROM transporte.solicitud WHERE estado <> 'ATENDIDA') AS solicitudes_abiertas`
  )
  return r.rows[0]
}

/* ---------------- Reservas y pagos ---------------- */

// Todas las reservas hechas desde la web, agrupadas por compra (con o sin pago).
export async function listarReservas({ estadoPago, texto }) {
  const filtros = []
  const valores = []
  if (estadoPago === 'SIN_PAGO') filtros.push('o.id_orden IS NULL')
  else if (estadoPago) {
    valores.push(estadoPago)
    filtros.push(`o.payment_status = $${valores.length}`)
  }
  if (texto) {
    valores.push(`%${texto}%`)
    const i = valores.length
    filtros.push(`(o.codigo ILIKE $${i} OR o.numero_reserva ILIKE $${i} OR p.dni LIKE $${i}
                   OR (p.nombres || ' ' || p.apellidos) ILIKE $${i} OR ('RES-' || g.primera) ILIKE $${i})`)
  }
  const r = await query(
    `WITH g AS (
       SELECT re.id_orden, re.id_viaje, re.id_pasajero, MIN(re.id_reserva) AS primera,
              array_agg(re.id_reserva ORDER BY re.id_reserva) AS ids,
              array_agg(a.numero ORDER BY a.numero) AS asientos,
              string_agg(DISTINCT re.estado, ', ') AS estado_reserva,
              MIN(re.fecha_reserva) AS fecha_reserva
         FROM transporte.reserva re
         JOIN transporte.asiento a ON a.id_asiento = re.id_asiento
        GROUP BY re.id_orden, re.id_viaje, re.id_pasajero
     )
     SELECT COALESCE(o.numero_reserva, 'RES-' || g.primera) AS numero_reserva, g.ids, g.asientos,
            g.estado_reserva, g.fecha_reserva,
            p.nombres || ' ' || p.apellidos AS pasajero, p.dni AS documento,
            co.nombre || ' → ' || cd.nombre AS ruta, v.fecha_salida AS salida, b.modelo AS servicio,
            o.id_orden, o.codigo AS boleta, o.amount_cents, o.payment_method, o.payment_status,
            o.payment_reference, o.risk_score, o.risk_level, o.risk_reasons, o.client_country, o.client_ip,
            o.review_note, o.reviewed_by
       FROM g
       JOIN transporte.pasajero p ON p.id_pasajero = g.id_pasajero
       JOIN transporte.viaje v    ON v.id_viaje = g.id_viaje
       JOIN transporte.ruta r     ON r.id_ruta = v.id_ruta
       JOIN transporte.ciudad co  ON co.id_ciudad = r.id_ciudad_origen
       JOIN transporte.ciudad cd  ON cd.id_ciudad = r.id_ciudad_destino
       JOIN transporte.bus b      ON b.id_bus = v.id_bus
       LEFT JOIN transporte.orden_pago o ON o.id_orden = g.id_orden
      ${filtros.length ? 'WHERE ' + filtros.join(' AND ') : ''}
      ORDER BY g.fecha_reserva DESC
      LIMIT 200`,
    valores
  )
  return r.rows.map((f) => ({ ...f, documento: f.documento.trim() }))
}

const TRANSICIONES = {
  confirmar: { desde: ['PENDIENTE', 'EN_REVISION'], a: 'PAGADO', reserva: 'CONFIRMADA' },
  rechazar: { desde: ['PENDIENTE', 'EN_REVISION'], a: 'RECHAZADO', reserva: 'CANCELADA' },
  cancelar: { desde: ['PENDIENTE', 'EN_REVISION', 'PAGADO'], a: 'CANCELADO', reserva: 'CANCELADA' },
}

// Confirmar / rechazar / cancelar un pago simulado. Cancelar o rechazar libera los asientos.
export async function cambiarEstadoPago(idOrden, accion, admin, nota) {
  const t = TRANSICIONES[accion]
  if (!t) throw http(400, 'Acción no válida.')
  const cliente = await pool.connect()
  try {
    await cliente.query('BEGIN')
    const o = await cliente.query('SELECT payment_status FROM transporte.orden_pago WHERE id_orden = $1 FOR UPDATE', [idOrden])
    if (o.rowCount === 0) throw http(404, 'Pago no encontrado.')
    if (!t.desde.includes(o.rows[0].payment_status))
      throw http(409, `No se puede ${accion} un pago en estado ${o.rows[0].payment_status}.`)
    const r = await cliente.query(
      `UPDATE transporte.orden_pago
          SET payment_status = $2::varchar, reviewed_at = now(), reviewed_by = $3, review_note = $4,
              paid_at = CASE WHEN $2::varchar = 'PAGADO' THEN now() ELSE paid_at END
        WHERE id_orden = $1
        RETURNING id_orden, codigo, payment_status`,
      [idOrden, t.a, admin, nota || null]
    )
    await cliente.query('UPDATE transporte.reserva SET estado = $2 WHERE id_orden = $1', [idOrden, t.reserva])
    await cliente.query('COMMIT')
    return r.rows[0]
  } catch (err) {
    await cliente.query('ROLLBACK').catch(() => {})
    throw err
  } finally {
    cliente.release()
  }
}

// Cancela reservas que aún no tienen pago (libera los asientos).
export async function cancelarReservasSinPago(ids) {
  const r = await query(
    `UPDATE transporte.reserva SET estado = 'CANCELADA'
      WHERE id_reserva = ANY($1::bigint[]) AND id_orden IS NULL AND estado = 'ACTIVA'
      RETURNING id_reserva`,
    [ids]
  )
  if (r.rowCount === 0) throw http(409, 'No hay reservas sin pago para cancelar.')
  return { canceladas: r.rowCount }
}

/* ---------------- Viajes y unidades ---------------- */

export async function listarViajes({ fecha, origen, destino, soloLlenos, estado }) {
  // Las salidas que ya partieron se muestran casi llenas (1 a 3 asientos libres)
  await query('SELECT transporte.completar_salidas_pasadas()')
  // Con origen y destino elegidos se crean las salidas de esa ruta si aún no existen
  if (origen && destino && origen !== destino) {
    await query('SELECT transporte.generar_viajes($1, $2, $3::date)', [origen, destino, fecha])
  }
  const valores = [fecha]
  const filtros = ['v.fecha_salida >= $1::date', 'v.fecha_salida < $1::date + 1']
  if (origen) {
    valores.push(origen)
    filtros.push(`co.nombre = $${valores.length}`)
  }
  if (destino) {
    valores.push(destino)
    filtros.push(`cd.nombre = $${valores.length}`)
  }
  if (estado) {
    valores.push(estado)
    filtros.push(`v.estado = $${valores.length}`)
  }
  const r = await query(
    `SELECT * FROM (
       SELECT v.id_viaje AS id, co.nombre AS origen, cd.nombre AS destino, b.modelo AS servicio, b.placa,
              v.fecha_salida AS salida, v.fecha_llegada AS llegada_prevista,
              v.fecha_salida_real AS salida_real, v.fecha_llegada_real AS llegada_real,
              v.estado, b.capacidad, ${OCUPADOS} AS ocupados,
              (v.fecha_salida > now()) AS vendible
         FROM transporte.viaje v
         JOIN transporte.ruta r    ON r.id_ruta = v.id_ruta
         JOIN transporte.ciudad co ON co.id_ciudad = r.id_ciudad_origen
         JOIN transporte.ciudad cd ON cd.id_ciudad = r.id_ciudad_destino
         JOIN transporte.bus b     ON b.id_bus = v.id_bus
        WHERE ${filtros.join(' AND ')}
     ) x
     ${soloLlenos ? 'WHERE x.ocupados >= x.capacidad' : ''}
     ORDER BY x.salida, x.origen, x.destino
     LIMIT 300`,
    valores
  )
  return r.rows
}

// Control de salida y llegada de las unidades.
const ACCIONES_VIAJE = {
  salio: { estado: 'EN_RUTA', set: 'fecha_salida_real = now()' },
  llego: { estado: 'FINALIZADO', set: 'fecha_llegada_real = now(), fecha_salida_real = COALESCE(fecha_salida_real, fecha_salida)' },
  demorado: { estado: 'DEMORADO', set: 'fecha_salida_real = NULL' },
  programado: { estado: 'PROGRAMADO', set: 'fecha_salida_real = NULL, fecha_llegada_real = NULL' },
}

export async function cambiarEstadoViaje(idViaje, accion) {
  const a = ACCIONES_VIAJE[accion]
  if (!a) throw http(400, 'Acción no válida.')
  const r = await query(
    `UPDATE transporte.viaje SET estado = $2, ${a.set}
      WHERE id_viaje = $1
      RETURNING id_viaje AS id, estado, fecha_salida_real AS salida_real, fecha_llegada_real AS llegada_real`,
    [idViaje, a.estado]
  )
  if (r.rowCount === 0) throw http(404, 'Viaje no encontrado.')
  return r.rows[0]
}

/* ---------------- Solicitudes (reclamos, sugerencias, devoluciones, cambios) ---------------- */

export async function listarSolicitudes({ estado, tipo }) {
  const valores = []
  const filtros = []
  if (estado) {
    valores.push(estado)
    filtros.push(`estado = $${valores.length}`)
  }
  if (tipo) {
    valores.push(tipo)
    filtros.push(`tipo = $${valores.length}`)
  }
  const r = await query(
    `SELECT id_solicitud AS id, 'SOL-' || lpad(id_solicitud::text, 5, '0') AS numero, tipo, nombre,
            codigo_reserva, mensaje, estado, respuesta, created_at AS fecha, updated_at AS actualizado
       FROM transporte.solicitud
      ${filtros.length ? 'WHERE ' + filtros.join(' AND ') : ''}
      ORDER BY (estado = 'ATENDIDA'), created_at DESC
      LIMIT 200`,
    valores
  )
  return r.rows
}

export async function actualizarSolicitud(id, { estado, respuesta }) {
  if (!ESTADOS_SOLICITUD.includes(estado)) throw http(400, 'Estado no válido.')
  const texto = String(respuesta ?? '').trim()
  if (texto.length > 1000) throw http(400, 'La respuesta es demasiado larga.')
  const r = await query(
    `UPDATE transporte.solicitud SET estado = $2, respuesta = COALESCE(NULLIF($3, ''), respuesta), updated_at = now()
      WHERE id_solicitud = $1
      RETURNING id_solicitud AS id, estado, respuesta`,
    [id, estado, texto]
  )
  if (r.rowCount === 0) throw http(404, 'Solicitud no encontrada.')
  return r.rows[0]
}

/* ---------------- Fraude ---------------- */

export async function listarIntentos() {
  const r = await query(
    `SELECT i.id_intento AS id, i.created_at AS fecha, i.client_ip AS ip, i.documento, i.client_country AS pais,
            i.payment_method AS metodo, i.amount_cents, i.risk_score, i.resultado, o.codigo AS boleta
       FROM transporte.intento_pago i
       LEFT JOIN transporte.orden_pago o ON o.id_orden = i.id_orden
      ORDER BY i.created_at DESC
      LIMIT 100`
  )
  return r.rows
}

/* ---------------- Usuarios (cuentas de clientes) ---------------- */

export async function listarUsuarios({ texto }) {
  const valores = []
  let filtro = ''
  if (texto) {
    valores.push(`%${texto.toLowerCase()}%`)
    filtro = `WHERE lower(u.usuario || ' ' || u.nombre || ' ' || COALESCE(u.correo, '') || ' ' || COALESCE(u.celular, '') || ' ' || p.dni) LIKE $1`
  }
  const r = await query(
    `SELECT u.id_usuario AS id, u.usuario, u.nombre, p.dni AS documento, u.celular, u.correo, u.estado,
            u.created_at AS creado, u.updated_at AS modificado, u.ultimo_acceso,
            (SELECT COUNT(DISTINCT COALESCE(r.id_orden::text, r.id_reserva::text))
               FROM transporte.reserva r WHERE r.id_pasajero = u.id_pasajero) AS reservas
       FROM transporte.usuario_cliente u
       JOIN transporte.pasajero p ON p.id_pasajero = u.id_pasajero
       ${filtro}
      ORDER BY u.created_at DESC
      LIMIT 300`,
    valores
  )
  return r.rows
}

// Edita nombre, contacto o estado (ACTIVO / BLOQUEADO). El contacto también se copia al pasajero.
// Los nombres de columna vienen del validador (nombre, celular, correo, estado), nunca del usuario.
const COLUMNAS_USUARIO = ['nombre', 'celular', 'correo', 'estado']

export async function editarUsuario(idUsuario, cambios) {
  const campos = []
  const valores = [idUsuario]
  for (const [k, v] of Object.entries(cambios)) {
    if (!COLUMNAS_USUARIO.includes(k)) continue
    valores.push(v)
    campos.push(`${k} = $${valores.length}`)
  }
  const cliente = await pool.connect()
  try {
    await cliente.query('BEGIN')
    const r = await cliente.query(
      `UPDATE transporte.usuario_cliente SET ${campos.join(', ')}, updated_at = now()
        WHERE id_usuario = $1
        RETURNING id_usuario AS id, usuario, nombre, celular, correo, estado, id_pasajero`,
      valores
    )
    if (r.rowCount === 0) throw http(404, 'Usuario no encontrado.')
    const u = r.rows[0]
    if ('celular' in cambios || 'correo' in cambios) {
      await cliente.query('UPDATE transporte.pasajero SET telefono = $2, correo = $3 WHERE id_pasajero = $1', [
        u.id_pasajero,
        u.celular,
        u.correo,
      ])
    }
    await cliente.query('COMMIT')
    return { id: u.id, usuario: u.usuario, nombre: u.nombre, celular: u.celular, correo: u.correo, estado: u.estado }
  } catch (err) {
    await cliente.query('ROLLBACK').catch(() => {})
    if (err.code === '23514') throw http(400, 'Datos no válidos para este usuario.')
    throw err
  } finally {
    cliente.release()
  }
}

// Guarda una nueva contraseña (ya cifrada) para el usuario.
export async function cambiarClaveUsuario(idUsuario, claveHash) {
  const r = await query(
    `UPDATE transporte.usuario_cliente SET clave_hash = $2, updated_at = now()
      WHERE id_usuario = $1 RETURNING usuario`,
    [idUsuario, claveHash]
  )
  if (r.rowCount === 0) throw http(404, 'Usuario no encontrado.')
  return r.rows[0]
}
