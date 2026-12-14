function error400(m) {
  const e = new Error(m)
  e.status = 400
  return e
}

const DNI = /^\d{8}$/
const NOMBRE = /^[\p{L}][\p{L} .'-]{0,99}$/u

// Valida { asientos: [n, ...], pasajero: { nombres, apellidos, dni } }
export function validarReserva(body) {
  const b = body ?? {}
  const asientos = Array.isArray(b.asientos) ? b.asientos.map(Number) : []
  if (asientos.length < 1 || asientos.length > 10) throw error400('Elige entre 1 y 10 asientos.')
  if (asientos.some((n) => !Number.isInteger(n) || n < 1 || n > 200) || new Set(asientos).size !== asientos.length)
    throw error400('Asientos no v\u00e1lidos.')

  const p = b.pasajero ?? {}
  const nombres = String(p.nombres ?? '').trim()
  const apellidos = String(p.apellidos ?? '').trim()
  const dni = String(p.dni ?? '').trim()
  if (!NOMBRE.test(nombres) || !NOMBRE.test(apellidos)) throw error400('Escribe nombres y apellidos (solo letras).')
  if (!DNI.test(dni)) throw error400('El documento debe tener 8 d\u00edgitos.')
  return { asientos, pasajero: { nombres, apellidos, dni } }
}