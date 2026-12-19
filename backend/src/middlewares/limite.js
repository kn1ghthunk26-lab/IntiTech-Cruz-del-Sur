// Límite simple de peticiones por IP, en memoria (suficiente para la demo en localhost).
import { http, ipCliente } from '../utils/http.js'

export function limitePorIp({ max, ventanaMs, mensaje }) {
  const registros = new Map()
  return (req, _res, next) => {
    const ahora = Date.now()
    const ip = ipCliente(req)
    const lista = (registros.get(ip) ?? []).filter((t) => ahora - t < ventanaMs)
    if (lista.length >= max) return next(http(429, mensaje))
    lista.push(ahora)
    registros.set(ip, lista)
    if (registros.size > 5000) registros.clear() // evita crecer sin límite
    next()
  }
}
