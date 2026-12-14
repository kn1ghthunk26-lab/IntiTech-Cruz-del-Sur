// Lee y valida las variables de entorno una sola vez.
const requeridas = ['DB_NAME', 'DB_USER', 'DB_PASSWORD']
const faltan = requeridas.filter((k) => !process.env[k])
if (faltan.length) {
  console.error(`Faltan variables en .env: ${faltan.join(', ')}`)
  process.exit(1)
}

export const env = {
  port: Number(process.env.PORT) || 3000,
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  },
}
