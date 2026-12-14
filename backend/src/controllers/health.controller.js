import { query } from '../config/db.js'

export function estadoApi(_req, res) {
  res.json({ ok: true, servicio: 'cruz-del-sur-api', hora: new Date().toISOString() })
}

export async function estadoBaseDatos(_req, res) {
  try {
    const r = await query('SELECT current_database() AS base, version() AS version')
    res.json({ ok: true, base: r.rows[0].base, version: r.rows[0].version })
  } catch (err) {
    // No se expone el detalle interno al cliente.
    console.error('Fallo de conexión a PostgreSQL:', err.message)
    res.status(503).json({ ok: false, error: 'No se pudo conectar con la base de datos' })
  }
}
