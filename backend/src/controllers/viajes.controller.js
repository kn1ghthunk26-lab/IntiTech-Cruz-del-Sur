import { buscarViajes, asientosDeViaje } from '../services/viajes.service.js'
import { validarBusqueda, validarIdViaje } from '../validators/viajes.validator.js'

export async function obtenerViajes(req, res) {
  const filtros = await validarBusqueda(req.query)
  res.json({ ok: true, datos: await buscarViajes(filtros) })
}

export async function obtenerAsientos(req, res) {
  const id = validarIdViaje(req.params.id)
  const datos = await asientosDeViaje(id)
  if (!datos) return res.status(404).json({ ok: false, error: 'Viaje no encontrado' })
  res.json({ ok: true, datos })
}
