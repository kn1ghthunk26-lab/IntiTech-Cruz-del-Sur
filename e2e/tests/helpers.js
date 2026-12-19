// Ayudas para las pruebas: datos de prueba y llamadas directas a la API.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export const API = 'http://localhost:3001/api' // backend de pruebas (ver playwright.config.js)

// Fecha AAAA-MM-DD dentro de n días (hora de Perú)
export function fechaEn(dias) {
  const f = new Date(Date.now() + dias * 86_400_000)
  return f.toLocaleDateString('en-CA', { timeZone: 'America/Lima' })
}

// Documento ficticio distinto en cada ejecución (8 dígitos)
export const documentoUnico = () => String(10_000_000 + Math.floor(Math.random() * 89_999_999))

// IP ficticia distinta para que los casos de fraude no se mezclen (cabecera X-Demo-IP)
export const ipUnica = () => `10.${rand(255)}.${rand(255)}.${rand(255)}`
const rand = (n) => Math.floor(Math.random() * n)

// Usuario y clave del administrador desde backend/.env (no se escriben en el código)
export function credencialesAdmin() {
  const ruta = fileURLToPath(new URL('../../backend/.env', import.meta.url))
  const texto = readFileSync(ruta, 'utf8')
  const valor = (k) => (texto.match(new RegExp(`^${k}=(.*)$`, 'm'))?.[1] ?? '').trim()
  return { usuario: valor('ADMIN_USUARIO') || 'admin', clave: valor('ADMIN_CLAVE') }
}

async function json(respuesta) {
  const cuerpo = await respuesta.json()
  return { status: respuesta.status(), ...cuerpo }
}

// Busca una salida vendible y devuelve { viaje, libres } con asientos libres.
export async function viajeConAsientos(request, { origen = 'Lima', destino = 'Arequipa', dias = 2 } = {}) {
  const r = await json(await request.get(`${API}/viajes`, { params: { origen, destino, fecha: fechaEn(dias) } }))
  const viaje = r.datos.find((v) => v.vendible && v.asientos_libres >= 4)
  if (!viaje) throw new Error('No hay salidas con asientos libres para la prueba')
  const a = await json(await request.get(`${API}/viajes/${viaje.id}/asientos`))
  const libres = a.datos.asientos.filter((x) => !x.ocupado).map((x) => x.numero)
  return { viaje, libres }
}

// Crea una reserva por API y devuelve sus datos.
export async function reservar(request, { asientos, documento, viaje }) {
  return json(
    await request.post(`${API}/reservas`, {
      data: { viajeId: viaje.id, asientos, pasajero: { nombre: 'Persona Prueba', documento, celular: '987654321' } },
    })
  )
}

export async function pagar(request, cuerpo, ip) {
  return json(await request.post(`${API}/pagos`, { data: cuerpo, headers: ip ? { 'X-Demo-IP': ip } : {} }))
}

export async function loginAdmin(request) {
  const r = await json(await request.post(`${API}/admin/login`, { data: credencialesAdmin() }))
  return r.datos.token
}
