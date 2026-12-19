// Cálculo del monto en el SERVIDOR. Nunca se confía en un monto enviado por el navegador.
// Se trabaja en céntimos (enteros) para evitar errores de redondeo con decimales.

export const MAX_ASIENTOS = 4

// Convierte un precio en soles (número o texto "180.50") a céntimos enteros.
export function aCentimos(precio) {
  const n = typeof precio === 'string' ? Number(precio) : precio
  if (typeof n !== 'number' || !Number.isFinite(n) || n < 0) {
    throw new Error('Precio no válido')
  }
  return Math.round(n * 100)
}

// Monto total de una compra: precio base del viaje x cantidad de asientos.
export function calcularMontoCentimos(precioBase, cantidadAsientos) {
  if (!Number.isInteger(cantidadAsientos) || cantidadAsientos < 1 || cantidadAsientos > MAX_ASIENTOS) {
    throw new Error(`La cantidad de asientos debe estar entre 1 y ${MAX_ASIENTOS}`)
  }
  return aCentimos(precioBase) * cantidadAsientos
}

// 18050 -> "180.50"
export function formatearSoles(centimos) {
  if (!Number.isInteger(centimos)) throw new Error('Monto no válido')
  const signo = centimos < 0 ? '-' : ''
  const abs = Math.abs(centimos)
  return `${signo}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`
}
