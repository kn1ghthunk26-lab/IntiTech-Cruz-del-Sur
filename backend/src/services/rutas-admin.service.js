// Panel de administrador: rutas. Agregar (con ciudades existentes o una ciudad nueva),
// pausar indicando el motivo, reanudar y quitar (retirar) rutas.
// Una ruta no se borra de la base: guarda el historial de viajes y pagos. Al quitarla
// queda RETIRADA (no aparece en la venta) y se puede restaurar.
import { pool, query } from '../config/db.js'
import { http } from '../utils/http.js'

// Reservas vigentes en salidas futuras de la ruta "ru"
const RESERVAS_FUTURAS = `(
  SELECT COUNT(*) FROM transporte.reserva re
    JOIN transporte.viaje v ON v.id_viaje = re.id_viaje
   WHERE v.id_ruta = ru.id_ruta AND v.fecha_salida > now()
     AND (re.estado = 'CONFIRMADA' OR (re.estado = 'ACTIVA' AND re.fecha_expiracion > now()))
)::int`

const SELECT_RUTA = `
  SELECT ru.id_ruta AS id, co.nombre AS origen, co.departamento AS departamento_origen,
         cd.nombre AS destino, cd.departamento AS departamento_destino,
         ru.estado, ru.motivo, ru.estado_desde,
         COALESCE(ru.frecuencia, CASE WHEN transporte.ruta_demandada(co.nombre, cd.nombre) THEN 'ALTA' ELSE 'BAJA' END) AS frecuencia,
         (ru.frecuencia IS NULL) AS frecuencia_automatica,
         EXTRACT(EPOCH FROM ru.duracion_estimada) / 3600 AS duracion_horas,
         ru.distancia_km, ru.created_at AS creada,
         ${RESERVAS_FUTURAS} AS reservas_futuras
    FROM transporte.ruta ru
    JOIN transporte.ciudad co ON co.id_ciudad = ru.id_ciudad_origen
    JOIN transporte.ciudad cd ON cd.id_ciudad = ru.id_ciudad_destino`

export async function listarRutas({ texto, estado }) {
  const valores = []
  const filtros = []
  if (texto) {
    valores.push(`%${texto.toLowerCase()}%`)
    filtros.push(`lower(co.nombre || ' ' || cd.nombre) LIKE $${valores.length}`)
  }
  if (estado) {
    valores.push(estado)
    filtros.push(`ru.estado = $${valores.length}`)
  } else {
    filtros.push(`ru.estado <> 'RETIRADA'`) // las retiradas se ven con su filtro
  }
  const r = await query(
    `${SELECT_RUTA}
      WHERE ${filtros.join(' AND ')}
      ORDER BY (ru.estado = 'PAUSADA') DESC, ru.created_at DESC, (co.nombre = 'Lima') DESC, co.nombre, cd.nombre
      LIMIT 700`,
    valores
  )
  return r.rows
}

async function unaRuta(cliente, idRuta) {
  const r = await cliente.query(`${SELECT_RUTA} WHERE ru.id_ruta = $1`, [idRuta])
  if (r.rowCount === 0) throw http(404, 'Ruta no encontrada.')
  return r.rows[0]
}

// Devuelve el id de la ciudad; si no existe y hay departamento, la crea con su terminal.
async function ciudad(cliente, nombre, departamento, creadas) {
  const r = await cliente.query('SELECT id_ciudad, nombre, estado FROM transporte.ciudad WHERE lower(nombre) = lower($1)', [nombre])
  if (r.rowCount) {
    if (r.rows[0].estado !== 'ACTIVO') {
      await cliente.query(`UPDATE transporte.ciudad SET estado = 'ACTIVO' WHERE id_ciudad = $1`, [r.rows[0].id_ciudad])
    }
    return r.rows[0].id_ciudad
  }
  if (!departamento) throw http(400, `La ciudad «${nombre}» no existe: indica su departamento para crearla.`)
  const nueva = await cliente.query(
    `INSERT INTO transporte.ciudad (nombre, departamento, estado) VALUES ($1, $2, 'ACTIVO') RETURNING id_ciudad`,
    [nombre, departamento]
  )
  const id = nueva.rows[0].id_ciudad
  await cliente.query(
    `INSERT INTO transporte.terminal (id_empresa, nombre, direccion, id_ciudad)
     VALUES ((SELECT id_empresa FROM transporte.empresa ORDER BY id_empresa LIMIT 1), $1, 'Dirección referencial', $2)`,
    [`Terminal ${nombre}`, id]
  )
  creadas.push(nombre)
  return id
}

async function terminalDe(cliente, idCiudad) {
  const r = await cliente.query('SELECT id_terminal FROM transporte.terminal WHERE id_ciudad = $1 ORDER BY id_terminal LIMIT 1', [idCiudad])
  return r.rows[0]?.id_terminal ?? null
}

// Crea la ruta o, si estaba retirada, la restaura con los nuevos datos.
async function guardarRuta(cliente, idOrigen, idDestino, datos) {
  const existe = await cliente.query(
    'SELECT id_ruta, estado FROM transporte.ruta WHERE id_ciudad_origen = $1 AND id_ciudad_destino = $2 FOR UPDATE',
    [idOrigen, idDestino]
  )
  const valores = [datos.frecuencia, datos.duracionHoras, datos.distanciaKm]
  if (existe.rowCount) {
    const { id_ruta: id, estado } = existe.rows[0]
    if (estado !== 'RETIRADA') return { id, accion: 'EXISTE', estado }
    await cliente.query(
      `UPDATE transporte.ruta
          SET estado = 'ACTIVA', motivo = NULL, estado_desde = now(), frecuencia = $2,
              duracion_estimada = make_interval(hours => $3::int), distancia_km = $4
        WHERE id_ruta = $1`,
      [id, ...valores]
    )
    await reprogramarSalidas(cliente, id)
    return { id, accion: 'RESTAURADA' }
  }
  const r = await cliente.query(
    `INSERT INTO transporte.ruta (id_ciudad_origen, id_ciudad_destino, id_terminal_origen, id_terminal_destino,
                                  frecuencia, duracion_estimada, distancia_km, estado, estado_desde)
     VALUES ($1, $2, $3, $4, $5, make_interval(hours => $6::int), $7, 'ACTIVA', now())
     RETURNING id_ruta`,
    [idOrigen, idDestino, await terminalDe(cliente, idOrigen), await terminalDe(cliente, idDestino), ...valores]
  )
  return { id: r.rows[0].id_ruta, accion: 'CREADA' }
}

async function enTransaccion(fn) {
  const cliente = await pool.connect()
  try {
    await cliente.query('BEGIN')
    const resultado = await fn(cliente)
    await cliente.query('COMMIT')
    return resultado
  } catch (err) {
    await cliente.query('ROLLBACK').catch(() => {})
    if (err.code === '23505') throw http(409, 'Esa ruta o ciudad se acaba de crear. Actualiza la lista.')
    throw err
  } finally {
    cliente.release()
  }
}

export async function crearRuta(datos) {
  return enTransaccion(async (cliente) => {
    const creadas = []
    const idOrigen = await ciudad(cliente, datos.origen, datos.departamentoOrigen, creadas)
    const idDestino = await ciudad(cliente, datos.destino, datos.departamentoDestino, creadas)
    if (String(idOrigen) === String(idDestino)) throw http(400, 'El origen y el destino deben ser distintos.')

    const ida = await guardarRuta(cliente, idOrigen, idDestino, datos)
    if (ida.accion === 'EXISTE') {
      const estado = ida.estado === 'PAUSADA' ? ' (está pausada: puedes reanudarla)' : ''
      throw http(409, `La ruta ${datos.origen} → ${datos.destino} ya existe${estado}.`)
    }
    const regreso = datos.regreso ? await guardarRuta(cliente, idDestino, idOrigen, datos) : null

    const rutas = [await unaRuta(cliente, ida.id)]
    if (regreso && regreso.accion !== 'EXISTE') rutas.push(await unaRuta(cliente, regreso.id))
    return { rutas, ciudadesNuevas: creadas, regresoExistia: regreso?.accion === 'EXISTE' }
  })
}

// Las salidas futuras que se anularon al quitar la ruta vuelven a programarse
async function reprogramarSalidas(cliente, idRuta) {
  await cliente.query(
    `UPDATE transporte.viaje SET estado = 'PROGRAMADO'
      WHERE id_ruta = $1 AND estado = 'CANCELADO' AND fecha_salida > now()`,
    [idRuta]
  )
}

export async function pausarRuta(idRuta, motivo) {
  return enTransaccion(async (cliente) => {
    const r = await cliente.query(
      `UPDATE transporte.ruta SET estado = 'PAUSADA', motivo = $2, estado_desde = now()
        WHERE id_ruta = $1 AND estado = 'ACTIVA' RETURNING id_ruta`,
      [idRuta, motivo]
    )
    if (r.rowCount === 0) {
      const actual = await unaRuta(cliente, idRuta)
      throw http(409, `La ruta ya está ${actual.estado.toLowerCase()}.`)
    }
    return unaRuta(cliente, idRuta)
  })
}

export async function reanudarRuta(idRuta) {
  return enTransaccion(async (cliente) => {
    const r = await cliente.query(
      `UPDATE transporte.ruta SET estado = 'ACTIVA', motivo = NULL, estado_desde = now()
        WHERE id_ruta = $1 AND estado <> 'ACTIVA' RETURNING id_ruta`,
      [idRuta]
    )
    if (r.rowCount === 0) {
      await unaRuta(cliente, idRuta)
      throw http(409, 'La ruta ya está activa.')
    }
    await reprogramarSalidas(cliente, idRuta)
    return unaRuta(cliente, idRuta)
  })
}

// Quitar: la ruta queda RETIRADA y sus salidas futuras se anulan. Si hay clientes con
// reservas en salidas futuras, primero hay que cambiarles la fecha o devolverlas.
export async function retirarRuta(idRuta, motivo) {
  return enTransaccion(async (cliente) => {
    const ruta = await unaRuta(cliente, idRuta)
    if (ruta.estado === 'RETIRADA') throw http(409, 'La ruta ya fue quitada.')
    if (ruta.reservas_futuras > 0)
      throw http(
        409,
        `No se puede quitar: hay ${ruta.reservas_futuras} asiento(s) reservado(s) en salidas futuras. ` +
          'Pausa la ruta y, en «Viajes y unidades», cambia la fecha o registra la devolución de esas reservas.'
      )
    await cliente.query(
      `UPDATE transporte.ruta SET estado = 'RETIRADA', motivo = $2, estado_desde = now() WHERE id_ruta = $1`,
      [idRuta, motivo || null]
    )
    const anuladas = await cliente.query(
      `UPDATE transporte.viaje SET estado = 'CANCELADO'
        WHERE id_ruta = $1 AND fecha_salida > now() AND estado = 'PROGRAMADO'`,
      [idRuta]
    )
    return { ...(await unaRuta(cliente, idRuta)), salidasAnuladas: anuladas.rowCount }
  })
}
