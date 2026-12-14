export function noEncontrado(_req, res) {
  res.status(404).json({ ok: false, error: 'Ruta no encontrada' })
}

// Debe ir al final: captura cualquier error lanzado en los controladores.
// eslint-disable-next-line no-unused-vars
export function manejarErrores(err, _req, res, _next) {
  const estado = err.status || 500
  if (estado >= 500) console.error(err)
  res.status(estado).json({ ok: false, error: estado === 500 ? 'Error interno del servidor' : err.message })
}
