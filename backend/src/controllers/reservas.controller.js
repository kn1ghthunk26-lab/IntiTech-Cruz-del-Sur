import { crearReservaSimulada } from '../services/reservas.service.js'
import { validarReserva } from '../validators/reservas.validator.js'

export async function crearReserva(req, res) {
  const datos = validarReserva(req.body)
  const reserva = await crearReservaSimulada(datos)
  res.status(201).json({ ok: true, datos: reserva })
}
