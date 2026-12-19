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

  // No se buscan (ni venden) viajes de fechas pasadas. CURRENT_DATE usa la hora de Perú.
  const pasada = await query('SELECT $1::date < CURRENT_DATE AS pasada', [fecha])
  if (pasada.rows[0].pasada) throw error400('Esa fecha ya pasó: elige hoy o una fecha futura.')
  const lejana = await query("SELECT $1::date > (CURRENT_DATE + INTERVAL '3 months')::date AS lejana", [fecha])
  if (lejana.rows[0].lejana) throw error400('Solo se puede reservar hasta 3 meses desde hoy.')

  // Estado de la ruta (el administrador puede pausarla con un motivo o retirarla)
  const ruta = await query(
    `SELECT ru.estado, ru.motivo
       FROM transporte.ruta ru
       JOIN transporte.ciudad co ON co.id_ciudad = ru.id_ciudad_origen
       JOIN transporte.ciudad cd ON cd.id_ciudad = ru.id_ciudad_destino
      WHERE co.nombre = $1 AND cd.nombre = $2`,
    [origen, destino]
  )
  const nombre = `${origen} → ${destino}`
  if (ruta.rowCount === 0) throw error400(`Todavía no hay una ruta ${nombre}. Elige otro destino.`)
  const { estado, motivo } = ruta.rows[0]
  if (estado === 'PAUSADA')
    throw error400(`La ruta ${nombre} está pausada temporalmente${motivo ? ': ' + motivo : ''}. Prueba más adelante o elige otra ruta.`)
  if (estado !== 'ACTIVA') throw error400(`La ruta ${nombre} ya no está disponible.`)
  return { origen, destino, fecha }
}

export function validarIdViaje(valor) {
  if (!/^\d{1,18}$/.test(String(valor))) throw error400('Identificador de viaje no válido.')
  return String(valor)
}
