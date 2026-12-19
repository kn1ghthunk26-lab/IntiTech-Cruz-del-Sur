// Validaciones de contacto y cuenta (las mismas reglas que el backend).
export const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

// Devuelve los errores del contacto elegido (celular o correo)
export function erroresContacto(d) {
  const e = {}
  if (d.contacto === 'CORREO') {
    if (!CORREO.test(d.correo.trim())) e.correo = 'Escribe un correo válido (por ejemplo, nombre@gmail.com).'
  } else if (!/^9\d{8}$/.test(d.celular)) {
    e.celular = 'El celular debe tener 9 dígitos y empezar con 9.'
  }
  return e
}

export function erroresCuenta(d) {
  const e = {}
  if (!/^[a-z0-9._-]{4,30}$/.test(d.usuario))
    e.usuario = 'De 4 a 30 caracteres: letras minúsculas, números, punto, guion o guion bajo.'
  if (d.clave.length < 8 || !/[a-zA-Z]/.test(d.clave) || !/\d/.test(d.clave))
    e.clave = 'Al menos 8 caracteres, con letras y números.'
  else if (d.clave !== d.clave2) e.clave2 = 'Las contraseñas no coinciden.'
  return e
}

// Contacto que se envía al servidor: solo el medio elegido
export const contactoDe = (d) =>
  d.contacto === 'CORREO' ? { correo: d.correo.trim().toLowerCase() } : { celular: d.celular }

export const DATOS_CONTACTO = { contacto: 'CELULAR', celular: '', correo: '' }
export const DATOS_CUENTA = { usuario: '', clave: '', clave2: '' }
