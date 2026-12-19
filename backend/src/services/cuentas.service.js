// Cuentas de clientes (demo): crear, iniciar sesión y ver "Mis viajes".
import { pool, query } from '../config/db.js'
import { http } from '../utils/http.js'
import { cifrarClave, claveCorrecta } from '../utils/claves.js'
import { crearToken } from '../middlewares/auth.js'

// Crea la cuenta dentro de una transacción ya abierta (la usa también la reserva).
// Si el pasajero ya tiene esa misma cuenta y la clave coincide, no hace nada (reenvío).
export async function crearCuentaEn(cliente, { idPasajero, nombre, usuario, clave, celular, correo }) {
  const existente = await cliente.query(
    'SELECT usuario, clave_hash FROM transporte.usuario_cliente WHERE id_pasajero = $1',
    [idPasajero]
  )
  if (existente.rowCount) {
    const c = existente.rows[0]
    if (c.usuario === usuario && (await claveCorrecta(clave, c.clave_hash))) return { usuario, creada: false }
    throw http(409, 'Este documento ya tiene una cuenta. Inicia sesión en «Pasajero frecuente» o desmarca «Crear cuenta».')
  }
  const ocupado = await cliente.query('SELECT 1 FROM transporte.usuario_cliente WHERE usuario = $1', [usuario])
  if (ocupado.rowCount) throw http(409, `El usuario «${usuario}» ya existe. Elige otro.`)

  await cliente.query(
    `INSERT INTO transporte.usuario_cliente (usuario, clave_hash, nombre, id_pasajero, celular, correo)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [usuario, await cifrarClave(clave), nombre, idPasajero, celular, correo]
  )
  return { usuario, creada: true }
}

// Pasajero por documento (lo crea si no existe) y guarda su contacto.
export async function pasajeroConContacto(cliente, { nombres, apellidos, documento, celular, correo }) {
  const p = await cliente.query(
    `INSERT INTO transporte.pasajero (nombres, apellidos, dni, telefono, correo)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (dni) DO UPDATE
        SET telefono = COALESCE(EXCLUDED.telefono, transporte.pasajero.telefono),
            correo   = COALESCE(EXCLUDED.correo, transporte.pasajero.correo)
     RETURNING id_pasajero`,
    [nombres, apellidos, documento, celular, correo]
  )
  return p.rows[0].id_pasajero
}

export function separarNombre(nombre) {
  const partes = nombre.split(' ')
  const apellidos = partes.length > 1 ? partes.pop() : '(sin dato)'
  return { nombres: partes.join(' '), apellidos }
}

// POST /api/cuentas: crear cuenta desde "Pasajero frecuente"
export async function registrar(datos) {
  const cliente = await pool.connect()
  try {
    await cliente.query('BEGIN')
    const idPasajero = await pasajeroConContacto(cliente, { ...separarNombre(datos.nombre), ...datos })
    const r = await crearCuentaEn(cliente, { idPasajero, ...datos })
    await cliente.query('COMMIT')
    return r
  } catch (err) {
    await cliente.query('ROLLBACK').catch(() => {})
    throw err
  } finally {
    cliente.release()
  }
}

// POST /api/cuentas/login
export async function iniciarSesion({ usuario, clave }) {
  const r = await query(
    'SELECT id_usuario, usuario, nombre, clave_hash, estado FROM transporte.usuario_cliente WHERE usuario = $1',
    [usuario]
  )
  const cuenta = r.rows[0]
  // Se verifica igual aunque no exista, para no revelar qué usuarios existen por el tiempo de respuesta.
  const ok = await claveCorrecta(clave, cuenta?.clave_hash ?? 'scrypt$AAAAAAAAAAAAAAAAAAAAAA==$' + 'A'.repeat(88))
  if (!cuenta || !ok) throw http(401, 'Usuario o contraseña incorrectos.')
  if (cuenta.estado !== 'ACTIVO') throw http(403, 'Tu cuenta está bloqueada. Comunícate con Atención al cliente.')
  await query('UPDATE transporte.usuario_cliente SET ultimo_acceso = now() WHERE id_usuario = $1', [cuenta.id_usuario])
  return { ...crearToken(cuenta.usuario, 'CLIENTE', { id: cuenta.id_usuario }), usuario: cuenta.usuario, nombre: cuenta.nombre }
}

// GET /api/cuentas/yo: datos de la cuenta y sus viajes (reservas de su pasajero)
export async function miCuenta(idUsuario) {
  const c = await query(
    `SELECT u.usuario, u.nombre, u.celular, u.correo, u.estado, u.id_pasajero, p.dni AS documento
       FROM transporte.usuario_cliente u
       JOIN transporte.pasajero p ON p.id_pasajero = u.id_pasajero
      WHERE u.id_usuario = $1`,
    [idUsuario]
  )
  if (c.rowCount === 0) throw http(401, 'La cuenta ya no existe. Inicia sesión otra vez.')
  const cuenta = c.rows[0]
  if (cuenta.estado !== 'ACTIVO') throw http(403, 'Tu cuenta está bloqueada. Comunícate con Atención al cliente.')

  const viajes = await query(
    `SELECT COALESCE(o.codigo, 'RES-' || MIN(r.id_reserva)) AS numero,
            co.nombre AS origen, cd.nombre AS destino, v.fecha_salida AS salida, b.modelo AS servicio,
            array_agg(a.numero ORDER BY a.numero) AS asientos,
            o.payment_method AS metodo, COALESCE(o.payment_status, 'SIN PAGO') AS estado_pago,
            o.amount_cents, MIN(r.estado) AS estado_reserva, o.codigo AS boleta
       FROM transporte.reserva r
       JOIN transporte.viaje v   ON v.id_viaje = r.id_viaje
       JOIN transporte.ruta ru   ON ru.id_ruta = v.id_ruta
       JOIN transporte.ciudad co ON co.id_ciudad = ru.id_ciudad_origen
       JOIN transporte.ciudad cd ON cd.id_ciudad = ru.id_ciudad_destino
       JOIN transporte.bus b     ON b.id_bus = v.id_bus
       JOIN transporte.asiento a ON a.id_asiento = r.id_asiento
       LEFT JOIN transporte.orden_pago o ON o.id_orden = r.id_orden
      WHERE r.id_pasajero = $1
      GROUP BY o.id_orden, o.codigo, o.payment_method, o.payment_status, o.amount_cents,
               v.id_viaje, co.nombre, cd.nombre, v.fecha_salida, b.modelo
      ORDER BY v.fecha_salida DESC
      LIMIT 50`,
    [cuenta.id_pasajero]
  )
  const { id_pasajero: _omitido, ...perfil } = cuenta
  return { ...perfil, viajes: viajes.rows }
}
