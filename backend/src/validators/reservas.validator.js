import { validarContacto, validarUsuario, validarClave } from './cuentas.validator.js'

function error400(mensaje) {
  const e = new Error(mensaje)
  e.status = 400
  return e
}

// Valida el cuerpo de POST /api/reservas. Devuelve datos limpios o lanza un error 400.
export function validarReserva(cuerpo) {
  const c = cuerpo ?? {}

  const viajeId = String(c.viajeId ?? '')
  if (!/^\d{1,18}$/.test(viajeId)) throw error400('Viaje no válido.')

  const asientos = c.asientos
  if (!Array.isArray(asientos) || asientos.length < 1 || asientos.length > 4)
    throw error400('Elige entre 1 y 4 asientos.')
  if (!asientos.every((n) => Number.isInteger(n) && n >= 1 && n <= 99))
    throw error400('Número de asiento no válido.')
  if (new Set(asientos).size !== asientos.length) throw error400('Hay asientos repetidos.')

  const nombre = String(c.pasajero?.nombre ?? '').trim().replace(/\s+/g, ' ')
  const documento = String(c.pasajero?.documento ?? '').trim()
  if (!nombre || nombre.length > 100) throw error400('Escribe un nombre (máximo 100 caracteres).')
  if (!/^\d{8}$/.test(documento)) throw error400('El documento ficticio debe tener 8 dígitos.')

  // "Juan Carlos Perez" -> nombres "Juan Carlos", apellidos "Perez"
  const partes = nombre.split(' ')
  const apellidos = partes.length > 1 ? partes.pop() : '(sin dato)'
  const nombres = partes.join(' ')

  const reemplazar = Array.isArray(c.reemplazar) ? c.reemplazar.map(String) : []
  if (reemplazar.length > 4 || !reemplazar.every((id) => /^\d{1,18}$/.test(id)))
    throw error400('Reservas a reemplazar no válidas.')

  // Contacto (celular o correo) y, si se pidió, la cuenta de usuario
  const contacto = validarContacto(c.pasajero)
  const cuenta = c.cuenta ? { usuario: validarUsuario(c.cuenta.usuario), clave: validarClave(c.cuenta.clave) } : null

  return {
    viajeId,
    asientos: [...asientos].sort((a, b) => a - b),
    pasajero: { nombre, nombres, apellidos, documento, ...contacto },
    cuenta,
    reemplazar,
  }
}
