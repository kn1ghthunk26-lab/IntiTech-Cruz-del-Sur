import { http, ID } from '../utils/http.js'
import { METODOS } from '../microservicios/pagos/proveedores.js'

// Valida el cuerpo de POST /api/pagos. El MONTO no se acepta: lo calcula el servidor.
export function validarPago(cuerpo) {
  const c = cuerpo ?? {}

  const reservas = Array.isArray(c.reservas) ? c.reservas.map(String) : []
  if (reservas.length < 1 || reservas.length > 4 || !reservas.every((id) => ID.test(id)))
    throw http(400, 'Reserva no válida.')
  if (new Set(reservas).size !== reservas.length) throw http(400, 'Reserva repetida.')

  const documento = String(c.documento ?? '').trim()
  if (!/^\d{8}$/.test(documento)) throw http(400, 'El documento ficticio debe tener 8 dígitos.')

  const metodo = String(c.metodo ?? '').toUpperCase()
  if (!METODOS.includes(metodo)) throw http(400, 'Método de pago no válido.')

  const pais = String(c.pais ?? 'PE').toUpperCase()
  if (!/^[A-Z]{2}$/.test(pais)) throw http(400, 'País no válido.')

  const datos = c.datos && typeof c.datos === 'object' && !Array.isArray(c.datos) ? c.datos : {}
  return { reservas, documento, metodo, pais, datos }
}

export function validarConsultaComprobante(codigo, documento) {
  const cod = String(codigo ?? '').trim().toUpperCase()
  if (!/^B\d{3}-\d{6,10}$/.test(cod)) throw http(400, 'Número de boleta no válido.')
  const doc = String(documento ?? '').trim()
  if (!/^\d{8}$/.test(doc)) throw http(400, 'El documento ficticio debe tener 8 dígitos.')
  return { codigo: cod, documento: doc }
}
