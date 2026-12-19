import pg from 'pg'
import { env } from './env.js'

// Las fechas "timestamp" se devuelven tal cual (sin convertir zona horaria) y los numeric como número.
pg.types.setTypeParser(1114, (v) => v)
pg.types.setTypeParser(1700, (v) => parseFloat(v))
// int8 (bigint) llega como texto; los montos en céntimos y conteos caben de sobra en un número.
pg.types.setTypeParser(20, (v) => (Number.isSafeInteger(Number(v)) ? Number(v) : v))

// Un pool reutiliza conexiones. Toda consulta debe ser parametrizada: query('... $1', [valor]).
// La sesión usa la hora de Perú: así "now()" se compara bien con las horas de salida
// (también dentro de Docker, donde el servidor está en UTC).
export const pool = new pg.Pool({
  ...env.db,
  max: 10,
  idleTimeoutMillis: 30000,
  options: `-c TimeZone=${env.zonaHoraria}`,
})

pool.on('error', (err) => console.error('Error inesperado en PostgreSQL:', err.message))

export const query = (texto, parametros = []) => pool.query(texto, parametros)
