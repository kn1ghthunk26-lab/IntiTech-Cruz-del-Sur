import pg from 'pg'
import { env } from './env.js'

// Las fechas "timestamp" se devuelven tal cual (sin convertir zona horaria) y los numeric como número.
pg.types.setTypeParser(1114, (v) => v)
pg.types.setTypeParser(1700, (v) => parseFloat(v))

// Un pool reutiliza conexiones. Toda consulta debe ser parametrizada: query('... $1', [valor]).
export const pool = new pg.Pool({ ...env.db, max: 10, idleTimeoutMillis: 30000 })

pool.on('error', (err) => console.error('Error inesperado en PostgreSQL:', err.message))

export const query = (texto, parametros = []) => pool.query(texto, parametros)
