import { query } from '../config/db.js'

export async function listarCiudades() {
  const r = await query(
    `SELECT id_ciudad AS id, nombre, departamento, region
       FROM transporte.ciudad
      WHERE estado = 'ACTIVO'
      ORDER BY (nombre = 'Lima') DESC, nombre`
  )
  return r.rows
}
