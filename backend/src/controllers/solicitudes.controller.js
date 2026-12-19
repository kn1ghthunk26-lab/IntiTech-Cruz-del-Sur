import { crearSolicitud, validarSolicitud } from '../services/solicitudes.service.js'

export async function registrarSolicitud(req, res) {
  const datos = validarSolicitud(req.body)
  res.status(201).json({ ok: true, datos: await crearSolicitud(datos) })
}
