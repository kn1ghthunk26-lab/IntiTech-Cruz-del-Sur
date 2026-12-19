// Lee y valida las variables de entorno una sola vez.
import { randomBytes } from 'node:crypto'

const requeridas = ['DB_NAME', 'DB_USER', 'DB_PASSWORD']
const faltan = requeridas.filter((k) => !process.env[k])
if (faltan.length) {
  console.error(`Faltan variables en .env: ${faltan.join(', ')}`)
  process.exit(1)
}

if (!process.env.ADMIN_CLAVE) {
  console.warn('Aviso: falta ADMIN_CLAVE en .env; el acceso de administrador queda desactivado.')
}

export const env = {
  port: Number(process.env.PORT) || 3000,
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  zonaHoraria: process.env.TZ_APP || 'America/Lima',
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  },
  admin: {
    usuario: process.env.ADMIN_USUARIO || 'admin',
    clave: process.env.ADMIN_CLAVE || '',
    // Firma de las sesiones de administrador. Si no se define, se genera al iniciar
    // (las sesiones se cierran al reiniciar el servidor).
    secreto: process.env.ADMIN_SECRETO || randomBytes(32).toString('hex'),
    horasSesion: 8,
  },
}
