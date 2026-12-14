import { validarIdViaje } from '../validators/viajes.validator.js'
import { validarReserva } from '../validators/reservas.validator.js'
import { reservarAsientos } from '../services/reservas.service.js'

export async function crearReserva(req, res) {
  const idViaje = validarIdViaje(req.params.id)
  const datos = validarReserva(req.body)
  res.status(201).json({ ok: true, datos: await reservarAsientos(idViaje, datos) })
}