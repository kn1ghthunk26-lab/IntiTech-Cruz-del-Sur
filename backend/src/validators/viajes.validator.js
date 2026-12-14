import { query } from '../config/db.js'

function error400(mensaje) {
  const e = new Error(mensaje)
  e.status = 400
  return e
}

const FECHA = /^\d{4}-\d{2}-\d{2}$/

// Valida ?origen=&destino=&fecha=AAAA-MM-DD. Devuelve valores limpios o lanza un error 400.
export async function validarBusqueda(q) {
  const origen = String(q.origen ?? '').trim()
  const destino = String(q.destino ?? '').trim()
  const fecha = String(q.fecha ?? '').trim()

  if (!origen || !destino || !fecha) throw error400('Indica origen, destino y fecha.')
  if (origen.length > 100 || destino.length > 100) throw error400('Nombre de ciudad demasiado largo.')
  if (origen === destino) throw error400('El origen y el destino deben ser distintos.')
  if (!FECHA.test(fecha) || Number.isNaN(Date.parse(fecha))) throw error400('La fecha debe tener el formato AAAA-MM-DD.')

  const ciudades = await query('SELECT nombre FROM transporte.ciudad WHERE nombre = ANY($1)', [[origen, destino]])
  if (ciudades.rowCount !== 2) throw error400('Origen o destino no existen.')
  return { origen, destino, fecha }
}

export function validarIdViaje(valor) {
  if (!/^\d{1,18}$/.test(String(valor))) throw error400('Identificador de viaje no válido.')
  return String(valor)
}
