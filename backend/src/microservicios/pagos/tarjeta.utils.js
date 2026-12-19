// Validaciones de tarjeta usadas SOLO en la demo. El servidor nunca recibe el número completo:
// el navegador valida y envía la marca y los 4 últimos dígitos.

// Algoritmo de Luhn (dígito verificador de las tarjetas).
export function luhnValido(numero) {
  const digitos = String(numero).replace(/\D/g, '')
  if (digitos.length < 13 || digitos.length > 19) return false
  let suma = 0
  let doble = false
  for (let i = digitos.length - 1; i >= 0; i--) {
    let d = Number(digitos[i])
    if (doble) {
      d *= 2
      if (d > 9) d -= 9
    }
    suma += d
    doble = !doble
  }
  return suma % 10 === 0
}

export function marcaDe(numero) {
  const n = String(numero).replace(/\D/g, '')
  if (/^4/.test(n)) return 'VISA'
  if (/^(5[1-5]|2[2-7])/.test(n)) return 'MASTERCARD'
  if (/^3[47]/.test(n)) return 'AMEX'
  if (/^3(0[0-5]|[68])/.test(n)) return 'DINERS'
  return 'OTRA'
}

export const MARCAS = ['VISA', 'MASTERCARD', 'AMEX', 'DINERS', 'OTRA']
