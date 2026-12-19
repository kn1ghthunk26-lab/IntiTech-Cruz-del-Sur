// Crea un error con código HTTP que el manejador de errores convierte en respuesta JSON.
export function http(status, mensaje, detalle) {
  const e = new Error(mensaje)
  e.status = status
  if (detalle !== undefined) e.detalle = detalle
  return e
}

export const ID = /^\d{1,18}$/

// IP del cliente. En la demo se acepta la cabecera X-Demo-IP (solo fuera de producción)
// para poder probar el límite por IP desde localhost.
export function ipCliente(req) {
  const demo = req.get('x-demo-ip')
  if (demo && process.env.NODE_ENV !== 'production' && /^[\w.:-]{3,64}$/.test(demo)) return demo
  return req.ip || req.socket?.remoteAddress || 'desconocida'
}
