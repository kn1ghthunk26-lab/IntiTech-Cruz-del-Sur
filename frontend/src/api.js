import { useEffect, useState } from 'react'
import { CIUDADES } from './data'

// Dirección de la API. Por defecto "/api": Vite la reenvía al backend (localhost:3000),
// así la página y la API salen por el mismo puerto (sirve también con el reenvío de
// puertos de VS Code). Se puede cambiar con VITE_API_URL en frontend/.env
const API_URL = import.meta.env.VITE_API_URL || '/api'

async function pedir(ruta, parametros = {}, ms = 6000, token) {
  const url = new URL(API_URL + ruta, window.location.origin)
  Object.entries(parametros).forEach(([clave, valor]) => url.searchParams.set(clave, valor))
  const control = new AbortController()
  const temporizador = setTimeout(() => control.abort(), ms)
  try {
    const headers = token ? { Authorization: `Bearer ${token}` } : undefined
    const respuesta = await fetch(url, { signal: control.signal, headers })
    const json = await respuesta.json().catch(() => ({}))
    if (!respuesta.ok || !json.ok) {
      const error = new Error(json.error || 'Error del servidor')
      error.status = respuesta.status
      if (json.detalle !== undefined) error.detalle = json.detalle // p. ej. asientos ocupados
      throw error
    }
    return json.datos
  } finally {
    clearTimeout(temporizador)
  }
}

// Envía JSON a la API (POST/PATCH). Lanza un error con .status si falla.
async function enviar(ruta, cuerpo, { metodo = 'POST', token, ms = 8000 } = {}) {
  const control = new AbortController()
  const temporizador = setTimeout(() => control.abort(), ms)
  try {
    const cabeceras = { 'Content-Type': 'application/json' }
    if (token) cabeceras.Authorization = `Bearer ${token}`
    const respuesta = await fetch(`${API_URL}${ruta}`, {
      method: metodo,
      headers: cabeceras,
      body: JSON.stringify(cuerpo ?? {}),
      signal: control.signal,
    })
    const json = await respuesta.json().catch(() => ({}))
    if (!respuesta.ok || !json.ok) {
      const error = new Error(json.error || 'Error del servidor')
      error.status = respuesta.status
      if (json.detalle !== undefined) error.detalle = json.detalle // p. ej. asientos ocupados
      throw error
    }
    return json.datos
  } finally {
    clearTimeout(temporizador)
  }
}

// Guarda una reserva simulada (los asientos quedan ocupados hasta la salida).
export const crearReserva = (cuerpo) => enviar('/reservas', cuerpo)

// Pago SIMULADO: no se cobra dinero real. El monto lo calcula el servidor.
export const registrarPago = (cuerpo) => enviar('/pagos', cuerpo)
export const verComprobante = (codigo, documento) =>
  pedir(`/pagos/comprobante/${encodeURIComponent(codigo)}`, { documento })

// Consultas, reclamos, sugerencias, devoluciones y cambios
export const enviarSolicitud = (cuerpo) => enviar('/solicitudes', cuerpo)

// Cuentas de clientes (demo)
export const registrarCuenta = (cuerpo) => enviar('/cuentas', cuerpo)
export const loginCuenta = (usuario, clave) => enviar('/cuentas/login', { usuario, clave })
export const miCuenta = (token) => pedir('/cuentas/yo', {}, 8000, token)

// Panel de administración (requiere token de sesión)
export const adminLogin = (usuario, clave) => enviar('/admin/login', { usuario, clave })
export const adminGet = (ruta, token, parametros = {}) => pedir(`/admin${ruta}`, parametros, 10000, token)
export const adminPost = (ruta, token, cuerpo) => enviar(`/admin${ruta}`, cuerpo, { token })
export const adminPatch = (ruta, token, cuerpo) => enviar(`/admin${ruta}`, cuerpo, { token, metodo: 'PATCH' })

export const buscarViajes = (origen, destino, fecha) => pedir('/viajes', { origen, destino, fecha })
export const obtenerAsientos = (idViaje) => pedir(`/viajes/${encodeURIComponent(idViaje)}/asientos`)

// Fecha de hoy en la zona horaria del navegador (AAAA-MM-DD)
export const hoyLocal = () => new Date().toLocaleDateString('en-CA')

// Fecha dentro de n días (AAAA-MM-DD)
export function fechaEn(dias) {
  const f = new Date()
  f.setDate(f.getDate() + dias)
  return f.toLocaleDateString('en-CA')
}

// Última fecha que se puede reservar: hoy + 3 meses (AAAA-MM-DD)
export function fechaMaxima() {
  const f = new Date()
  f.setMonth(f.getMonth() + 3)
  return f.toLocaleDateString('en-CA')
}

// La API devuelve "2026-12-14 19:30:00"
export const horaDe = (marca) => (marca ? marca.slice(11, 16) : '')
export const fechaDe = (marca) => (marca ? marca.slice(0, 10) : '')

// 18050 céntimos -> "180.50"
export const soles = (centimos) => (Number(centimos) / 100).toFixed(2)

// Compara textos sin tildes ni mayúsculas ("camana" encuentra "Camaná")
export const normalizar = (t) =>
  String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

// Ciudades desde la API; si el servidor no responde se usa data.js
let cache = null

// Tras agregar una ciudad desde el panel: la próxima pantalla vuelve a pedir la lista
export function olvidarCiudades() {
  cache = null
}
export function useCiudades() {
  const [ciudades, setCiudades] = useState(cache || CIUDADES)
  const [enLinea, setEnLinea] = useState(Boolean(cache))

  useEffect(() => {
    if (cache) return undefined
    let activo = true
    pedir('/ciudades')
      .then((datos) => {
        cache = datos.map((c) => c.nombre)
        if (activo) {
          setCiudades(cache)
          setEnLinea(true)
        }
      })
      .catch(() => {})
    return () => {
      activo = false
    }
  }, [])

  return { ciudades, enLinea }
}
