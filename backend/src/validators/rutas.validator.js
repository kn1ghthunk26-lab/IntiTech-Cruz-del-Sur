// Validación de los datos de rutas que envía el panel de administrador.
import { http } from '../utils/http.js'

const NOMBRE_CIUDAD = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ][A-Za-zÁÉÍÓÚÜÑáéíóúüñ .'-]{1,59}$/
const texto = (v, max) => String(v ?? '').trim().replace(/\s+/g, ' ').slice(0, max)

function nombreCiudad(valor, campo) {
  const nombre = texto(valor, 60)
  if (!nombre) throw http(400, `Indica la ciudad de ${campo}.`)
  if (!NOMBRE_CIUDAD.test(nombre)) throw http(400, `El nombre de la ciudad de ${campo} solo puede tener letras y espacios.`)
  // Primera letra de cada palabra en mayúscula: "san martín" -> "San Martín"
  return nombre.replace(/(^|[\s-])(\p{L})/gu, (_, sep, letra) => sep + letra.toUpperCase())
}

function departamento(valor, campo) {
  const d = texto(valor, 60)
  if (!d) return null
  if (!NOMBRE_CIUDAD.test(d)) throw http(400, `El departamento de ${campo} solo puede tener letras y espacios.`)
  return d.replace(/(^|[\s-])(\p{L})/gu, (_, sep, letra) => sep + letra.toUpperCase())
}

export function validarNuevaRuta(c = {}) {
  const origen = nombreCiudad(c.origen, 'origen')
  const destino = nombreCiudad(c.destino, 'destino')
  if (origen.toLowerCase() === destino.toLowerCase()) throw http(400, 'El origen y el destino deben ser distintos.')

  const duracionHoras = Number(c.duracionHoras)
  if (!Number.isInteger(duracionHoras) || duracionHoras < 1 || duracionHoras > 48)
    throw http(400, 'La duración del viaje debe ser de 1 a 48 horas (número entero).')

  let distanciaKm = null
  if (c.distanciaKm !== undefined && c.distanciaKm !== null && String(c.distanciaKm).trim() !== '') {
    distanciaKm = Number(c.distanciaKm)
    if (!Number.isFinite(distanciaKm) || distanciaKm < 1 || distanciaKm > 5000)
      throw http(400, 'La distancia debe estar entre 1 y 5000 km.')
  }

  const frecuencia = String(c.frecuencia ?? '').toUpperCase()
  if (!['ALTA', 'BAJA'].includes(frecuencia)) throw http(400, 'Elige la frecuencia: alta (6 salidas por día) o baja (3).')

  return {
    origen,
    destino,
    departamentoOrigen: departamento(c.departamentoOrigen, 'origen'),
    departamentoDestino: departamento(c.departamentoDestino, 'destino'),
    duracionHoras,
    distanciaKm,
    frecuencia,
    regreso: c.regreso !== false,
  }
}

export function validarMotivo(valor, obligatorio) {
  const motivo = texto(valor, 300)
  if (obligatorio && motivo.length < 5) throw http(400, 'Indica el motivo de la pausa (mínimo 5 caracteres).')
  return motivo || null
}
