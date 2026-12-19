import * as admin from '../services/admin.service.js'
import * as asientosAdmin from '../services/asientos-admin.service.js'
import * as rutasAdmin from '../services/rutas-admin.service.js'
import { validarNuevaRuta, validarMotivo } from '../validators/rutas.validator.js'
import { credencialesValidas, crearToken } from '../middlewares/auth.js'
import { http, ID } from '../utils/http.js'
import { TIPOS_SOLICITUD, ESTADOS_SOLICITUD } from '../services/solicitudes.service.js'
import { validarEdicionUsuario } from '../validators/cuentas.validator.js'
import { cifrarClave, claveTemporal } from '../utils/claves.js'

const FECHA = /^\d{4}-\d{2}-\d{2}$/
const ESTADOS_PAGO = ['PENDIENTE', 'PAGADO', 'EN_REVISION', 'RECHAZADO', 'CANCELADO', 'SIN_PAGO']
const ESTADOS_VIAJE = ['PROGRAMADO', 'EN_RUTA', 'FINALIZADO', 'CANCELADO', 'DEMORADO']

function id(valor) {
  if (!ID.test(String(valor))) throw http(400, 'Identificador no válido.')
  return String(valor)
}

const textoCorto = (v, max = 100) => String(v ?? '').trim().slice(0, max)

export function login(req, res) {
  const usuario = textoCorto(req.body?.usuario, 60)
  const clave = String(req.body?.clave ?? '').slice(0, 200)
  if (!usuario || !clave) throw http(400, 'Escribe usuario y contraseña.')
  if (!credencialesValidas(usuario, clave)) throw http(401, 'Usuario o contraseña incorrectos.')
  res.json({ ok: true, datos: { usuario, rol: 'ADMIN', ...crearToken(usuario) } })
}

export function sesion(req, res) {
  res.json({ ok: true, datos: { usuario: req.admin.u, rol: req.admin.rol } })
}

export async function resumen(_req, res) {
  res.json({ ok: true, datos: await admin.resumen() })
}

export async function reservas(req, res) {
  const estadoPago = textoCorto(req.query.estado, 20).toUpperCase()
  if (estadoPago && !ESTADOS_PAGO.includes(estadoPago)) throw http(400, 'Estado de pago no válido.')
  const texto = textoCorto(req.query.texto, 60)
  res.json({ ok: true, datos: await admin.listarReservas({ estadoPago, texto }) })
}

export async function accionPago(req, res) {
  const datos = await admin.cambiarEstadoPago(id(req.params.id), req.params.accion, req.admin.u, textoCorto(req.body?.nota, 300))
  res.json({ ok: true, datos })
}

export async function cancelarReservas(req, res) {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(String) : []
  if (ids.length < 1 || ids.length > 4 || !ids.every((x) => ID.test(x))) throw http(400, 'Reservas no válidas.')
  res.json({ ok: true, datos: await admin.cancelarReservasSinPago(ids) })
}

export async function viajes(req, res) {
  const fecha = textoCorto(req.query.fecha, 10)
  if (!FECHA.test(fecha) || Number.isNaN(Date.parse(fecha))) throw http(400, 'La fecha debe tener el formato AAAA-MM-DD.')
  const estado = textoCorto(req.query.estado, 20).toUpperCase()
  if (estado && !ESTADOS_VIAJE.includes(estado)) throw http(400, 'Estado de viaje no válido.')
  const datos = await admin.listarViajes({
    fecha,
    origen: textoCorto(req.query.origen),
    destino: textoCorto(req.query.destino),
    soloLlenos: req.query.llenos === '1',
    estado,
  })
  res.json({ ok: true, datos })
}

export async function accionViaje(req, res) {
  res.json({ ok: true, datos: await admin.cambiarEstadoViaje(id(req.params.id), req.params.accion) })
}

export async function solicitudes(req, res) {
  const estado = textoCorto(req.query.estado, 20).toUpperCase()
  const tipo = textoCorto(req.query.tipo, 20).toUpperCase()
  if (estado && !ESTADOS_SOLICITUD.includes(estado)) throw http(400, 'Estado no válido.')
  if (tipo && !TIPOS_SOLICITUD.includes(tipo)) throw http(400, 'Tipo no válido.')
  res.json({ ok: true, datos: await admin.listarSolicitudes({ estado, tipo }) })
}

export async function actualizarSolicitud(req, res) {
  const estado = textoCorto(req.body?.estado, 20).toUpperCase()
  res.json({ ok: true, datos: await admin.actualizarSolicitud(id(req.params.id), { estado, respuesta: req.body?.respuesta }) })
}

export async function intentos(_req, res) {
  res.json({ ok: true, datos: await admin.listarIntentos() })
}

/* ---------------- Usuarios (cuentas de clientes) ---------------- */

export async function usuarios(req, res) {
  res.json({ ok: true, datos: await admin.listarUsuarios({ texto: textoCorto(req.query.texto, 60) }) })
}

export async function editarUsuario(req, res) {
  res.json({ ok: true, datos: await admin.editarUsuario(id(req.params.id), validarEdicionUsuario(req.body)) })
}

// Restablece la contraseña: genera una clave temporal y la devuelve UNA sola vez.
export async function restablecerClave(req, res) {
  const temporal = claveTemporal()
  const u = await admin.cambiarClaveUsuario(id(req.params.id), await cifrarClave(temporal))
  res.json({ ok: true, datos: { usuario: u.usuario, claveTemporal: temporal } })
}

/* ---------------- Asientos de una salida (vaciar / cambio de fecha) ---------------- */

function numeroAsiento(valor) {
  const n = Number(valor)
  if (!Number.isInteger(n) || n < 1 || n > 80) throw http(400, 'Número de asiento no válido.')
  return n
}

export async function asientosViaje(req, res) {
  res.json({ ok: true, datos: await asientosAdmin.asientosDeViaje(id(req.params.id)) })
}

export async function vaciarAsiento(req, res) {
  const datos = await asientosAdmin.vaciarAsiento(id(req.params.id), numeroAsiento(req.params.numero), {
    devolucion: req.body?.devolucion === true,
    admin: req.admin.u,
  })
  res.json({ ok: true, datos })
}

export async function cambiarFecha(req, res) {
  const datos = await asientosAdmin.cambiarFecha(id(req.params.id), numeroAsiento(req.params.numero), id(req.body?.nuevoViajeId), {
    admin: req.admin.u,
  })
  res.json({ ok: true, datos })
}

export async function ubicarReserva(req, res) {
  const codigo = textoCorto(req.query.codigo, 30).toUpperCase()
  if (!/^(RES-\d{1,18}|B\d{3}-\d{6})$/.test(codigo)) throw http(400, 'Escribe un n.º de reserva (RES-…) o de boleta (B001-…).')
  res.json({ ok: true, datos: await asientosAdmin.ubicarReserva(codigo) })
}

/* ---------------- Rutas: agregar, pausar (con motivo), reanudar y quitar ---------------- */

export async function rutas(req, res) {
  const estado = textoCorto(req.query.estado, 10).toUpperCase()
  if (estado && !['ACTIVA', 'PAUSADA', 'RETIRADA'].includes(estado)) throw http(400, 'Estado de ruta no válido.')
  res.json({ ok: true, datos: await rutasAdmin.listarRutas({ texto: textoCorto(req.query.texto, 60), estado }) })
}

export async function crearRuta(req, res) {
  res.status(201).json({ ok: true, datos: await rutasAdmin.crearRuta(validarNuevaRuta(req.body)) })
}

export async function pausarRuta(req, res) {
  res.json({ ok: true, datos: await rutasAdmin.pausarRuta(id(req.params.id), validarMotivo(req.body?.motivo, true)) })
}

export async function reanudarRuta(req, res) {
  res.json({ ok: true, datos: await rutasAdmin.reanudarRuta(id(req.params.id)) })
}

export async function retirarRuta(req, res) {
  res.json({ ok: true, datos: await rutasAdmin.retirarRuta(id(req.params.id), validarMotivo(req.body?.motivo, false)) })
}
