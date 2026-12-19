import { query } from '../config/db.js'
import { http } from '../utils/http.js'

export const TIPOS_SOLICITUD = ['CONSULTA', 'QUEJA', 'RECLAMO', 'SUGERENCIA', 'DEVOLUCION', 'CAMBIO']
export const ESTADOS_SOLICITUD = ['PENDIENTE', 'EN_PROCESO', 'ATENDIDA']

export function validarSolicitud(c = {}) {
  const tipo = String(c.tipo ?? '').toUpperCase()
  if (!TIPOS_SOLICITUD.includes(tipo)) throw http(400, 'Tipo de solicitud no válido.')
  const nombre = String(c.nombre ?? '').trim().replace(/\s+/g, ' ')
  if (!nombre || nombre.length > 100) throw http(400, 'Escribe un nombre (máximo 100 caracteres).')
  const mensaje = String(c.mensaje ?? '').trim()
  if (mensaje.length < 10 || mensaje.length > 1000) throw http(400, 'El mensaje debe tener entre 10 y 1000 caracteres.')
  const codigoReserva = String(c.codigoReserva ?? '').trim().toUpperCase()
  if (codigoReserva && !/^[A-Z0-9-]{3,30}$/.test(codigoReserva)) throw http(400, 'Código de reserva no válido.')
  if (['DEVOLUCION', 'CAMBIO'].includes(tipo) && !codigoReserva)
    throw http(400, 'Para una devolución o un cambio indica el número de reserva o de boleta.')
  return { tipo, nombre, mensaje, codigoReserva: codigoReserva || null }
}

export async function crearSolicitud(d) {
  const r = await query(
    `INSERT INTO transporte.solicitud (tipo, nombre, codigo_reserva, mensaje)
     VALUES ($1, $2, $3, $4) RETURNING id_solicitud AS id, created_at AS fecha`,
    [d.tipo, d.nombre, d.codigoReserva, d.mensaje]
  )
  return { ...r.rows[0], numero: `SOL-${String(r.rows[0].id).padStart(5, '0')}` }
}
