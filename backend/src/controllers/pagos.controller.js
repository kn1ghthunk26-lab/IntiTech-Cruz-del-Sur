import { registrarPago, comprobantePublico } from '../services/pagos.service.js'
import { validarPago, validarConsultaComprobante } from '../validators/pagos.validator.js'
import { METODOS } from '../microservicios/pagos/proveedores.js'
import { ipCliente } from '../utils/http.js'

export function metodosPago(_req, res) {
  res.json({ ok: true, datos: METODOS, aviso: 'Pagos simulados: no se procesa dinero real.' })
}

export async function crearPago(req, res) {
  const datos = validarPago(req.body)
  const comprobante = await registrarPago({ ...datos, ip: ipCliente(req) })
  res.status(comprobante.repetido ? 200 : 201).json({ ok: true, datos: comprobante })
}

export async function verComprobante(req, res) {
  const filtro = validarConsultaComprobante(req.params.codigo, req.query.documento)
  res.json({ ok: true, datos: await comprobantePublico(filtro) })
}
