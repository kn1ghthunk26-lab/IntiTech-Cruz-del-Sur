export function noEncontrado(_req, res) {
  res.status(404).json({ ok: false, error: 'Ruta no encontrada' })
}

// Debe ir al final: captura cualquier error lanzado en los controladores.
// eslint-disable-next-line no-unused-vars
export function manejarErrores(err, _req, res, _next) {
  // JSON mal formado en el cuerpo de la petición
  if (err.type === 'entity.parse.failed') return res.status(400).json({ ok: false, error: 'JSON no válido' })
  const estado = err.status || 500
  if (estado >= 500) console.error(err)
  const cuerpo = { ok: false, error: estado === 500 ? 'Error interno del servidor' : err.message }
  if (err.detalle) cuerpo.detalle = err.detalle
  res.status(estado).json(cuerpo)
}
