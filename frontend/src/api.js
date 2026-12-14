import { useEffect, useState } from 'react'
import { CIUDADES } from './data'

// Dirección de la API. Se puede cambiar con VITE_API_URL en frontend/.env
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

async function pedir(ruta, parametros = {}, ms = 6000) {
  const url = new URL(API_URL + ruta)
  Object.entries(parametros).forEach(([clave, valor]) => url.searchParams.set(clave, valor))
  const control = new AbortController()
  const temporizador = setTimeout(() => control.abort(), ms)
  try {
    const respuesta = await fetch(url, { signal: control.signal })
    const json = await respuesta.json().catch(() => ({}))
    if (!respuesta.ok || !json.ok) {
      const error = new Error(json.error || 'Error del servidor')
      error.status = respuesta.status
      throw error
    }
    return json.datos
  } finally {
    clearTimeout(temporizador)
  }
}

// Guarda una reserva simulada (no hay boletos ni pagos). Lanza un error con .status si falla.
export async function crearReserva(cuerpo) {
  const control = new AbortController()
  const temporizador = setTimeout(() => control.abort(), 8000)
  try {
    const respuesta = await fetch(`${API_URL}/reservas`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cuerpo),
      signal: control.signal,
    })
    const json = await respuesta.json().catch(() => ({}))
    if (!respuesta.ok || !json.ok) {
      const error = new Error(json.error || 'Error del servidor')
      error.status = respuesta.status
      throw error
    }
    return json.datos
  } finally {
    clearTimeout(temporizador)
  }
}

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

// La API devuelve "2026-12-14 19:30:00"
export const horaDe = (marca) => (marca ? marca.slice(11, 16) : '')
export const fechaDe = (marca) => (marca ? marca.slice(0, 10) : '')

// Ciudades desde la API; si el servidor no responde se usa data.js
let cache = null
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
