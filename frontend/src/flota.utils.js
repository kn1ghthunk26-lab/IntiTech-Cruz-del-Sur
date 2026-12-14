import { FLOTA } from './data'

const SIN_DATOS = 'Descripción pendiente de validación.'

export function resumenDe(nombre) {
  const f = FLOTA.find((x) => x.nombre === nombre)
  return f ? f.resumen : SIN_DATOS
}
