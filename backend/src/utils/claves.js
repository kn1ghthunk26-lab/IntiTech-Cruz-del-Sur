// Contraseñas de clientes: se guardan cifradas con scrypt (incluido en Node, sin librerías).
// Formato guardado: scrypt$<sal base64>$<hash base64>
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const scryptAsync = promisify(scrypt)
const LARGO = 64

export async function cifrarClave(clave) {
  const sal = randomBytes(16)
  const hash = await scryptAsync(String(clave), sal, LARGO)
  return `scrypt$${sal.toString('base64')}$${hash.toString('base64')}`
}

export async function claveCorrecta(clave, guardada) {
  const [tipo, sal, hash] = String(guardada ?? '').split('$')
  if (tipo !== 'scrypt' || !sal || !hash) return false
  const esperado = Buffer.from(hash, 'base64')
  const calculado = await scryptAsync(String(clave), Buffer.from(sal, 'base64'), esperado.length)
  return timingSafeEqual(esperado, calculado)
}

// Clave temporal que entrega el administrador al restablecer (10 caracteres, letras y números)
export function claveTemporal() {
  const letras = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789'
  const bytes = randomBytes(10)
  let clave = Array.from(bytes, (b) => letras[b % letras.length]).join('')
  if (!/\d/.test(clave)) clave = clave.slice(0, 9) + '7'
  if (!/[a-z]/i.test(clave)) clave = 'k' + clave.slice(1)
  return clave
}
