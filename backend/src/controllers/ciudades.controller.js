import { listarCiudades } from '../services/ciudades.service.js'

export async function obtenerCiudades(_req, res) {
  res.json({ ok: true, datos: await listarCiudades() })
}
