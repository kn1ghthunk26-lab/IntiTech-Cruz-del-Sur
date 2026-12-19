// Antes de las pruebas: se asegura de que exista la base SOLO PARA PRUEBAS
// (sistema_transporte_pruebas) dentro del contenedor Docker cruzdelsur-db.
// Así las pruebas no llenan tu panel de administrador con pagos de prueba.
// La primera vez la crea y ejecuta 001, 002, 003 y 004 (tarda 1 a 2 minutos).
import { execFileSync } from 'node:child_process'

export const BD_PRUEBAS = 'sistema_transporte_pruebas'
const CONTENEDOR = 'cruzdelsur-db'

const enContenedor = (comando) =>
  execFileSync('docker', ['exec', CONTENEDOR, 'sh', '-c', comando], { encoding: 'utf8' }).trim()

export default async function prepararBd() {
  try {
    enContenedor('pg_isready -q')
  } catch {
    throw new Error(`No encuentro el contenedor ${CONTENEDOR}. Abre Docker Desktop y ejecuta "docker compose --env-file backend/.env up -d".`)
  }
  const psql = 'psql -v ON_ERROR_STOP=1 -q -U "$POSTGRES_USER"'
  const existe = enContenedor(`${psql} -d "$POSTGRES_DB" -tAc "SELECT 1 FROM pg_database WHERE datname = '${BD_PRUEBAS}'"`)
  if (existe === '1') return

  console.log(`Creando la base de pruebas ${BD_PRUEBAS} (solo la primera vez, 1 a 2 minutos)…`)
  enContenedor(`createdb -U "$POSTGRES_USER" ${BD_PRUEBAS}`)
  for (const archivo of ['001_esquema_transporte.sql', '002_datos_demo.sql', '003_pagos_fraude_admin.sql', '004_salidas_pasadas.sql']) {
    enContenedor(`${psql} -d ${BD_PRUEBAS} -f /docker-entrypoint-initdb.d/${archivo} > /dev/null`)
  }
}
