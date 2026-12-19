// Validaciones de contacto y de cuentas de clientes (datos de demostración).
import { http } from '../utils/http.js'

const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

// Contacto: celular peruano (9 dígitos, empieza con 9) y/o correo. Al menos uno.
export function validarContacto(c = {}) {
  const celular = String(c.celular ?? '').replace(/\D/g, '')
  const correo = String(c.correo ?? '').trim().toLowerCase()
  if (!celular && !correo) throw http(400, 'Indica un número de celular o un correo de contacto.')
  if (celular && !/^9\d{8}$/.test(celular)) throw http(400, 'El celular debe tener 9 dígitos y empezar con 9.')
  if (correo && (correo.length > 120 || !CORREO.test(correo))) throw http(400, 'Escribe un correo válido (por ejemplo, nombre@gmail.com).')
  return { celular: celular || null, correo: correo || null }
}

export function validarNombre(valor) {
  const nombre = String(valor ?? '').trim().replace(/\s+/g, ' ')
  if (!nombre || nombre.length > 100) throw http(400, 'Escribe un nombre (máximo 100 caracteres).')
  return nombre
}

export function validarDocumento(valor) {
  const documento = String(valor ?? '').trim()
  if (!/^\d{8}$/.test(documento)) throw http(400, 'El documento ficticio debe tener 8 dígitos.')
  return documento
}

// Usuario: 4 a 30 caracteres, letras minúsculas, números, punto, guion o guion bajo.
export function validarUsuario(valor) {
  const usuario = String(valor ?? '').trim().toLowerCase()
  if (!/^[a-z0-9._-]{4,30}$/.test(usuario))
    throw http(400, 'El usuario debe tener de 4 a 30 caracteres: letras, números, punto, guion o guion bajo.')
  return usuario
}

// Contraseña: 8 a 72 caracteres, con al menos una letra y un número.
export function validarClave(valor) {
  const clave = String(valor ?? '')
  if (clave.length < 8 || clave.length > 72 || !/[a-zA-Z]/.test(clave) || !/\d/.test(clave))
    throw http(400, 'La contraseña debe tener al menos 8 caracteres, con letras y números.')
  return clave
}

// Cuerpo de POST /api/cuentas (crear cuenta desde "Pasajero frecuente")
export function validarRegistro(c = {}) {
  return {
    nombre: validarNombre(c.nombre),
    documento: validarDocumento(c.documento),
    ...validarContacto(c),
    usuario: validarUsuario(c.usuario),
    clave: validarClave(c.clave),
  }
}

export function validarLogin(c = {}) {
  const usuario = String(c.usuario ?? '').trim().toLowerCase().slice(0, 30)
  const clave = String(c.clave ?? '').slice(0, 72)
  if (!usuario || !clave) throw http(400, 'Escribe tu usuario y contraseña.')
  return { usuario, clave }
}

// Cambios que puede hacer el administrador
export function validarEdicionUsuario(c = {}) {
  const cambios = {}
  if (c.nombre !== undefined) cambios.nombre = validarNombre(c.nombre)
  if (c.celular !== undefined || c.correo !== undefined) Object.assign(cambios, validarContacto(c))
  if (c.estado !== undefined) {
    if (!['ACTIVO', 'BLOQUEADO'].includes(c.estado)) throw http(400, 'Estado no válido.')
    cambios.estado = c.estado
  }
  if (Object.keys(cambios).length === 0) throw http(400, 'No hay cambios.')
  return cambios
}
