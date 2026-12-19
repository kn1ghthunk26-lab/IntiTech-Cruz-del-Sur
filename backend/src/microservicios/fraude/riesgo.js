// Puntuación de riesgo BÁSICA (solo demostración: no hay pagos reales).
// Función pura: recibe contadores ya calculados y devuelve { score, nivel, motivos, requiereRevision }.

export const UMBRAL_MEDIO = 40
export const UMBRAL_ALTO = 70 // desde aquí el pago queda EN_REVISION manual

// Países de prueba considerados sospechosos en la demo (no es una lista real).
export const PAISES_SOSPECHOSOS = ['KP', 'IR', 'SY', 'XX']
export const PAIS_LOCAL = 'PE'

export const REGLAS = {
  ipMedio: { limite: 3, puntos: 20 }, // más de 3 intentos de la misma IP en 10 min
  ipAlto: { limite: 5, puntos: 40 }, // más de 5 intentos de la misma IP en 10 min
  rapidos: { limite: 2, puntos: 30 }, // 2 o más intentos en el último minuto (IP o documento)
  paisExtranjero: 15,
  paisSospechoso: 45,
  montoAlto: { centimos: 80000, puntos: 10 }, // compras de más de S/ 800
}

/**
 * @param {object} d
 * @param {number} d.intentosIp10min  intentos previos de la misma IP en los últimos 10 minutos
 * @param {number} d.intentosUltimoMinuto intentos previos (misma IP o mismo documento) en el último minuto
 * @param {string} d.pais código ISO de 2 letras (demo)
 * @param {number} d.montoCentimos
 */
export function evaluarRiesgo({ intentosIp10min = 0, intentosUltimoMinuto = 0, pais = PAIS_LOCAL, montoCentimos = 0 } = {}) {
  let score = 0
  const motivos = []

  if (intentosIp10min > REGLAS.ipAlto.limite) {
    score += REGLAS.ipAlto.puntos
    motivos.push(`Límite de IP superado: ${intentosIp10min} intentos en 10 minutos`)
  } else if (intentosIp10min > REGLAS.ipMedio.limite) {
    score += REGLAS.ipMedio.puntos
    motivos.push(`Varios intentos desde la misma IP: ${intentosIp10min} en 10 minutos`)
  }

  if (intentosUltimoMinuto >= REGLAS.rapidos.limite) {
    score += REGLAS.rapidos.puntos
    motivos.push(`Intentos rápidos: ${intentosUltimoMinuto} en el último minuto`)
  }

  const codigo = String(pais || PAIS_LOCAL).toUpperCase()
  if (PAISES_SOSPECHOSOS.includes(codigo)) {
    score += REGLAS.paisSospechoso
    motivos.push(`País sospechoso (${codigo})`)
  } else if (codigo !== PAIS_LOCAL) {
    score += REGLAS.paisExtranjero
    motivos.push(`País distinto de Perú (${codigo})`)
  }

  if (montoCentimos > REGLAS.montoAlto.centimos) {
    score += REGLAS.montoAlto.puntos
    motivos.push('Monto alto')
  }

  score = Math.min(100, score)
  const nivel = score >= UMBRAL_ALTO ? 'ALTO' : score >= UMBRAL_MEDIO ? 'MEDIO' : 'BAJO'
  return { score, nivel, motivos, requiereRevision: nivel === 'ALTO' }
}
