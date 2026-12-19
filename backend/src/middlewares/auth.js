// Sesiones de ADMINISTRADOR y de CLIENTE (demo). Token firmado con HMAC-SHA256, sin librerías externas.
// Formato: base64url(JSON {u, rol, exp}) + "." + firma
import { createHmac, timingSafeEqual } from 'node:crypto'
import { env } from '../config/env.js'
import { http } from '../utils/http.js'

const firmar = (texto) => createHmac('sha256', env.admin.secreto).update(texto).digest('base64url')

function igualSeguro(a, b) {
  const x = Buffer.from(String(a))
  const y = Buffer.from(String(b))
  return x.length === y.length && timingSafeEqual(x, y)
}

export function credencialesValidas(usuario, clave) {
  if (!env.admin.clave) throw http(503, 'El acceso de administrador no está configurado (falta ADMIN_CLAVE en backend/.env).')
  // Se comparan ambas para que el tiempo de respuesta no revele cuál falló.
  const okUsuario = igualSeguro(usuario, env.admin.usuario)
  const okClave = igualSeguro(clave, env.admin.clave)
  return okUsuario && okClave
}

export function crearToken(usuario, rol = 'ADMIN', extra = {}) {
  const exp = Date.now() + env.admin.horasSesion * 3600 * 1000
  const cuerpo = Buffer.from(JSON.stringify({ ...extra, u: usuario, rol, exp })).toString('base64url')
  return { token: `${cuerpo}.${firmar(cuerpo)}`, expira: new Date(exp).toISOString() }
}

export function leerToken(token, rol = 'ADMIN') {
  const [cuerpo, firma] = String(token ?? '').split('.')
  if (!cuerpo || !firma || !igualSeguro(firma, firmar(cuerpo))) return null
  try {
    const datos = JSON.parse(Buffer.from(cuerpo, 'base64url').toString('utf8'))
    if (datos.rol !== rol || typeof datos.exp !== 'number' || datos.exp < Date.now()) return null
    return datos
  } catch {
    return null
  }
}

// Middleware: exige "Authorization: Bearer <token>" de un administrador.
export function soloAdmin(req, _res, next) {
  const [tipo, token] = String(req.get('authorization') ?? '').split(' ')
  const datos = tipo === 'Bearer' ? leerToken(token) : null
  if (!datos) return next(http(401, 'Inicia sesión como administrador.'))
  req.admin = datos
  next()
}

// Middleware: exige la sesión de un CLIENTE (cuenta creada en la página).
export function soloCliente(req, _res, next) {
  const [tipo, token] = String(req.get('authorization') ?? '').split(' ')
  const datos = tipo === 'Bearer' ? leerToken(token, 'CLIENTE') : null
  if (!datos) return next(http(401, 'Inicia sesión con tu cuenta.'))
  req.cliente = datos
  next()
}
