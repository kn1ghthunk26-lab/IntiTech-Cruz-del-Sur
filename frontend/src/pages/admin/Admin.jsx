import { useCallback, useEffect, useState } from 'react'
import { adminLogin, adminGet, adminPost, adminPatch, soles, hoyLocal, fechaDe, horaDe, useCiudades } from '../../api'
import { nombreMetodo } from '../booking/formatos'
import { AsientosViaje, BuscarReserva } from './AsientosAdmin'
import { Rutas } from './RutasAdmin'

const CLAVE_SESION = 'cds-admin'

const PESTANAS = [
  { id: 'resumen', texto: 'Resumen' },
  { id: 'reservas', texto: 'Reservas y pagos' },
  { id: 'viajes', texto: 'Viajes y unidades' },
  { id: 'rutas', texto: 'Rutas' },
  { id: 'solicitudes', texto: 'Reclamos y solicitudes' },
  { id: 'usuarios', texto: 'Usuarios' },
  { id: 'fraude', texto: 'Antifraude' },
  { id: 'noticias', texto: 'Noticias' },
]

const TIPOS = {
  CONSULTA: 'Consulta',
  QUEJA: 'Queja',
  RECLAMO: 'Reclamo',
  SUGERENCIA: 'Sugerencia',
  DEVOLUCION: 'Devolución',
  CAMBIO: 'Cambio',
}

function Estado({ valor }) {
  const clase = {
    PAGADO: 'estado-ok', CONFIRMADA: 'estado-ok', FINALIZADO: 'estado-ok', ATENDIDA: 'estado-ok', REGISTRADO: 'estado-ok',
    ACTIVO: 'estado-ok', BLOQUEADO: 'estado-mal',
    PENDIENTE: 'estado-pendiente', ACTIVA: 'estado-pendiente', PROGRAMADO: 'estado-pendiente', EN_PROCESO: 'estado-pendiente',
    EN_REVISION: 'estado-revision', DEMORADO: 'estado-revision', EN_RUTA: 'estado-revision',
    RECHAZADO: 'estado-mal', CANCELADO: 'estado-mal', CANCELADA: 'estado-mal', ERROR: 'estado-mal',
  }[valor]
  return <span className={`etiqueta-estado ${clase || ''}`}>{String(valor ?? '—').replace('_', ' ')}</span>
}

// Carga datos de la API y los vuelve a pedir cuando cambian los filtros (deps) o al llamar recargar().
function useDatos(cargar, deps) {
  const [estado, setEstado] = useState({ cargando: true, datos: null, error: '' })
  const [version, setVersion] = useState(0)
  const clave = JSON.stringify(deps)
  useEffect(() => {
    let activo = true
    cargar()
      .then((datos) => activo && setEstado({ cargando: false, datos, error: '' }))
      .catch((err) => activo && setEstado({ cargando: false, datos: null, error: err.message || 'Error al cargar' }))
    return () => {
      activo = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave, version])
  const recargar = useCallback(() => setVersion((v) => v + 1), [])
  return { ...estado, recargar }
}

function Cargando({ estado }) {
  if (estado.cargando && !estado.datos) return <p>Cargando…</p>
  if (estado.error) return <div className="aviso aviso-rojo">{estado.error}</div>
  return null
}

/* ---------------- Acceso ---------------- */
function Acceso({ onEntrar }) {
  const [usuario, setUsuario] = useState('')
  const [clave, setClave] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function entrar(event) {
    event.preventDefault()
    if (!usuario || !clave) return setError('Escribe usuario y contraseña.')
    setEnviando(true)
    setError('')
    try {
      onEntrar(await adminLogin(usuario.trim(), clave))
    } catch (err) {
      setError(err.status ? err.message : 'No se pudo conectar con el servidor.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <section className="pagina">
      <h1>Panel de administración</h1>
      <div className="aviso">
        Acceso solo para el rol <strong>administrador</strong>. Usuario y contraseña de la demo: variables
        ADMIN_USUARIO y ADMIN_CLAVE del archivo backend/.env.
      </div>
      <form className="panel formulario" onSubmit={entrar} noValidate>
        <label className="campo">
          Usuario
          <input value={usuario} autoComplete="username" onChange={(e) => setUsuario(e.target.value)} />
        </label>
        <label className="campo">
          Contraseña
          <input type="password" value={clave} autoComplete="current-password" onChange={(e) => setClave(e.target.value)} />
        </label>
        {error && (
          <p className="error-campo" role="alert">
            <span aria-hidden="true">⚠️</span> {error}
          </p>
        )}
        <div>
          <button className="btn btn-primario" type="submit" disabled={enviando}>
            {enviando ? 'Entrando…' : 'Entrar'}
          </button>
        </div>
      </form>
    </section>
  )
}

/* ---------------- Resumen ---------------- */
function Resumen({ token, irA }) {
  const r = useDatos(() => adminGet('/resumen', token), [token])
  const d = r.datos
  const tarjetas = d
    ? [
        ['Salidas de hoy', d.viajes_hoy, 'viajes'],
        ['Unidades llenas hoy', d.llenos_hoy, 'viajes'],
        ['En ruta / demoradas', `${d.en_ruta} / ${d.demorados}`, 'viajes'],
        ['Reservas de hoy', d.reservas_hoy, 'reservas'],
        ['Pagos pendientes', d.pagos_pendientes, 'reservas'],
        ['Pagos en revisión (fraude)', d.pagos_en_revision, 'reservas'],
        ['Total pagado (simulado)', `S/ ${soles(d.pagado_cents)}`, 'reservas'],
        ['Solicitudes abiertas', d.solicitudes_abiertas, 'solicitudes'],
      ]
    : []
  return (
    <>
      <Cargando estado={r} />
      <div className="grid grid-4 estadisticas">
        {tarjetas.map(([t, v, destino]) => (
          <button className="estadistica estadistica-boton" key={t} onClick={() => irA(destino)}>
            <strong>{v}</strong>
            <span>{t}</span>
          </button>
        ))}
      </div>
      <button className="btn btn-borde btn-chico" onClick={r.recargar}>
        Actualizar
      </button>
    </>
  )
}

/* ---------------- Reservas y pagos ---------------- */
function Reservas({ token }) {
  const [filtro, setFiltro] = useState({ estado: '', texto: '' })
  const [buscar, setBuscar] = useState(filtro)
  const [mensaje, setMensaje] = useState('')
  const r = useDatos(() => adminGet('/reservas', token, buscar), [token, buscar.estado, buscar.texto])

  async function accion(fila, tipo) {
    const textos = { confirmar: 'confirmar el pago', rechazar: 'rechazar el pago', cancelar: 'cancelar la compra' }
    if (!window.confirm(`¿Seguro que quieres ${textos[tipo] || 'cancelar la reserva'} de ${fila.numero_reserva}?`)) return
    setMensaje('')
    try {
      if (tipo === 'liberar') await adminPost('/reservas/cancelar', token, { ids: fila.ids })
      else await adminPost(`/pagos/${fila.id_orden}/${tipo}`, token, {})
      setMensaje(`${fila.numero_reserva}: acción realizada.`)
      r.recargar()
    } catch (err) {
      setMensaje(err.message)
    }
  }

  return (
    <>
      <form
        className="filtros filtros-admin"
        onSubmit={(e) => {
          e.preventDefault()
          setBuscar(filtro)
        }}
      >
        <label>
          Estado del pago
          <select value={filtro.estado} onChange={(e) => setFiltro({ ...filtro, estado: e.target.value })}>
            <option value="">Todos</option>
            <option value="SIN_PAGO">Sin pago</option>
            <option value="PENDIENTE">Pendiente</option>
            <option value="EN_REVISION">En revisión</option>
            <option value="PAGADO">Pagado</option>
            <option value="RECHAZADO">Rechazado</option>
            <option value="CANCELADO">Cancelado</option>
          </select>
        </label>
        <label>
          Buscar (reserva, boleta, DNI o nombre)
          <input value={filtro.texto} onChange={(e) => setFiltro({ ...filtro, texto: e.target.value })} />
        </label>
        <button className="btn btn-primario btn-chico" type="submit">
          Filtrar
        </button>
      </form>
      {mensaje && <div className="aviso" role="status">{mensaje}</div>}
      <Cargando estado={r} />
      {r.datos && r.datos.length === 0 && <div className="panel"><p>No hay reservas con ese filtro.</p></div>}
      {r.datos && r.datos.length > 0 && (
        <div className="tabla-scroll">
          <table className="tabla-admin">
            <thead>
              <tr>
                <th>Reserva</th>
                <th>Pasajero</th>
                <th>Viaje</th>
                <th>Asientos</th>
                <th>Pago</th>
                <th>Riesgo</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {r.datos.map((f) => (
                <tr key={f.ids.join('-')}>
                  <td>
                    <strong>{f.numero_reserva}</strong>
                    <br />
                    <span className="texto-suave">{f.boleta || 'Sin boleta'}</span>
                    <br />
                    <Estado valor={f.estado_reserva} />
                  </td>
                  <td>
                    {f.pasajero}
                    <br />
                    <span className="texto-suave">DNI {f.documento}</span>
                  </td>
                  <td>
                    {f.ruta}
                    <br />
                    <span className="texto-suave">
                      {fechaDe(f.salida)} {horaDe(f.salida)} · {f.servicio}
                    </span>
                  </td>
                  <td>{f.asientos.join(', ')}</td>
                  <td>
                    {f.id_orden ? (
                      <>
                        <Estado valor={f.payment_status} />
                        <br />
                        {nombreMetodo(f.payment_method)} · S/ {soles(f.amount_cents)}
                        <br />
                        <span className="texto-suave">{f.payment_reference}</span>
                      </>
                    ) : (
                      <span className="texto-suave">Sin pago</span>
                    )}
                  </td>
                  <td>
                    {f.id_orden ? (
                      <span title={(f.risk_reasons || []).join(' · ')}>
                        {f.risk_score} · {f.risk_level}
                        {f.client_country && f.client_country !== 'PE' ? ` · ${f.client_country}` : ''}
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="acciones">
                    {['PENDIENTE', 'EN_REVISION'].includes(f.payment_status) && (
                      <>
                        <button className="btn btn-primario btn-chico" onClick={() => accion(f, 'confirmar')}>
                          Confirmar pago
                        </button>
                        <button className="btn btn-borde btn-chico" onClick={() => accion(f, 'rechazar')}>
                          Rechazar
                        </button>
                      </>
                    )}
                    {['PENDIENTE', 'EN_REVISION', 'PAGADO'].includes(f.payment_status) && (
                      <button className="btn btn-borde btn-chico" onClick={() => accion(f, 'cancelar')}>
                        Cancelar / devolver
                      </button>
                    )}
                    {!f.id_orden && f.estado_reserva === 'ACTIVA' && (
                      <button className="btn btn-borde btn-chico" onClick={() => accion(f, 'liberar')}>
                        Liberar asientos
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

/* ---------------- Viajes y unidades ---------------- */
function Viajes({ token, codigoInicial, filtroInicial }) {
  const { ciudades } = useCiudades()
  const [filtro, setFiltro] = useState({ fecha: hoyLocal(), origen: 'Lima', destino: '', estado: '', llenos: false, ...filtroInicial })
  const [buscar, setBuscar] = useState(filtro)
  const [mensaje, setMensaje] = useState('')
  const [abierto, setAbierto] = useState(null) // { id, resaltar: [asientos] }
  const r = useDatos(
    () => adminGet('/viajes', token, { ...buscar, llenos: buscar.llenos ? '1' : '' }),
    [token, buscar.fecha, buscar.origen, buscar.destino, buscar.estado, buscar.llenos]
  )

  // Reserva encontrada por su código: se muestra su salida y se abren los asientos
  const abrirReserva = useCallback((res) => {
    const f = { fecha: res.fecha, origen: res.origen, destino: res.destino, estado: '', llenos: false }
    setFiltro(f)
    setBuscar(f)
    setAbierto({ id: res.viajeId, resaltar: res.asientos })
  }, [])

  async function accion(v, tipo) {
    setMensaje('')
    try {
      await adminPost(`/viajes/${v.id}/${tipo}`, token, {})
      r.recargar()
    } catch (err) {
      setMensaje(err.message)
    }
  }

  return (
    <>
      <form
        className="filtros filtros-admin"
        onSubmit={(e) => {
          e.preventDefault()
          setBuscar(filtro)
        }}
      >
        <label>
          Fecha
          <input type="date" value={filtro.fecha} onChange={(e) => setFiltro({ ...filtro, fecha: e.target.value })} />
        </label>
        <label>
          Origen
          <select value={filtro.origen} onChange={(e) => setFiltro({ ...filtro, origen: e.target.value })}>
            <option value="">Todos</option>
            {ciudades.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label>
          Destino
          <select value={filtro.destino} onChange={(e) => setFiltro({ ...filtro, destino: e.target.value })}>
            <option value="">Todos</option>
            {ciudades.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label>
          Estado
          <select value={filtro.estado} onChange={(e) => setFiltro({ ...filtro, estado: e.target.value })}>
            <option value="">Todos</option>
            <option value="PROGRAMADO">Programado</option>
            <option value="EN_RUTA">En ruta</option>
            <option value="DEMORADO">Demorado</option>
            <option value="FINALIZADO">Llegó</option>
          </select>
        </label>
        <label className="check">
          <input type="checkbox" checked={filtro.llenos} onChange={(e) => setFiltro({ ...filtro, llenos: e.target.checked })} />
          Solo unidades llenas
        </label>
        <button className="btn btn-primario btn-chico" type="submit">
          Ver
        </button>
      </form>
      <BuscarReserva token={token} inicial={codigoInicial} onEncontrada={abrirReserva} />
      {mensaje && <div className="aviso aviso-rojo">{mensaje}</div>}
      {abierto && (
        <AsientosViaje
          key={abierto.id}
          token={token}
          viajeId={abierto.id}
          resaltar={abierto.resaltar}
          onCerrar={() => setAbierto(null)}
          onCambio={r.recargar}
        />
      )}
      <Cargando estado={r} />
      {r.datos && (
        <p className="texto-suave">
          {r.datos.length} salida(s){r.datos.length === 300 ? ' (se muestran las primeras 300; usa los filtros)' : ''}.
        </p>
      )}
      {r.datos && r.datos.length > 0 && (
        <div className="tabla-scroll">
          <table className="tabla-admin">
            <thead>
              <tr>
                <th>Salida</th>
                <th>Ruta</th>
                <th>Unidad</th>
                <th>Ocupación</th>
                <th>Estado</th>
                <th>Llegada</th>
                <th>Control</th>
              </tr>
            </thead>
            <tbody>
              {r.datos.map((v) => {
                const lleno = v.ocupados >= v.capacidad
                const pct = Math.round((v.ocupados / v.capacidad) * 100)
                return (
                  <tr key={v.id}>
                    <td>
                      <strong>{horaDe(v.salida)}</strong>
                      <br />
                      <span className="texto-suave">{fechaDe(v.salida)}</span>
                    </td>
                    <td>
                      {v.origen} → {v.destino}
                    </td>
                    <td>
                      {v.placa}
                      <br />
                      <span className="texto-suave">{v.servicio}</span>
                    </td>
                    <td>
                      <div className="ocupacion" aria-label={`${v.ocupados} de ${v.capacidad} asientos`}>
                        <span style={{ width: `${pct}%` }} className={lleno ? 'lleno' : ''} />
                      </div>
                      {v.ocupados}/{v.capacidad} {lleno && <span className="etiqueta-estado estado-mal">LLENO</span>}
                    </td>
                    <td>
                      <Estado valor={v.estado} />
                    </td>
                    <td>
                      Prevista {horaDe(v.llegada_prevista)}
                      {v.llegada_real && (
                        <>
                          <br />
                          <strong>Real {fechaDe(v.llegada_real)} {horaDe(v.llegada_real)}</strong>
                        </>
                      )}
                    </td>
                    <td className="acciones">
                      <button
                        className={abierto?.id === v.id ? 'btn btn-primario btn-chico' : 'btn btn-borde btn-chico'}
                        onClick={() => setAbierto(abierto?.id === v.id ? null : { id: v.id, resaltar: [] })}
                      >
                        Ver asientos
                      </button>
                      {['PROGRAMADO', 'DEMORADO'].includes(v.estado) && (
                        <button className="btn btn-borde btn-chico" onClick={() => accion(v, 'salio')}>
                          Salió
                        </button>
                      )}
                      {v.estado === 'PROGRAMADO' && (
                        <button className="btn btn-borde btn-chico" onClick={() => accion(v, 'demorado')}>
                          Demorado
                        </button>
                      )}
                      {['EN_RUTA', 'DEMORADO', 'PROGRAMADO'].includes(v.estado) && (
                        <button className="btn btn-primario btn-chico" onClick={() => accion(v, 'llego')}>
                          Registrar llegada
                        </button>
                      )}
                      {v.estado !== 'PROGRAMADO' && (
                        <button className="btn btn-borde btn-chico" onClick={() => accion(v, 'programado')}>
                          Deshacer
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

/* ---------------- Solicitudes ---------------- */
function Solicitud({ s, token, onCambio, onGestionar }) {
  const [respuesta, setRespuesta] = useState(s.respuesta || '')
  const [error, setError] = useState('')
  async function guardar(estado) {
    setError('')
    try {
      await adminPatch(`/solicitudes/${s.id}`, token, { estado, respuesta })
      onCambio()
    } catch (err) {
      setError(err.message)
    }
  }
  return (
    <li className="panel solicitud">
      <div className="solicitud-cabecera">
        <strong>
          {s.numero} · {TIPOS[s.tipo] || s.tipo}
        </strong>
        <Estado valor={s.estado} />
        <span className="texto-suave">
          {fechaDe(s.fecha)} {horaDe(s.fecha)}
        </span>
      </div>
      <p>
        <strong>{s.nombre}</strong>
        {s.codigo_reserva ? ` · Reserva/boleta ${s.codigo_reserva}` : ''}
      </p>
      {s.codigo_reserva && ['CAMBIO', 'DEVOLUCION'].includes(s.tipo) && (
        <button className="btn btn-primario btn-chico" onClick={() => onGestionar(s.codigo_reserva)}>
          {s.tipo === 'CAMBIO' ? 'Gestionar cambio de fecha' : 'Gestionar devolución'}
        </button>
      )}
      <p>{s.mensaje}</p>
      <label className="campo">
        Respuesta (simulada)
        <textarea rows="2" value={respuesta} onChange={(e) => setRespuesta(e.target.value)} />
      </label>
      {error && <p className="error-campo">{error}</p>}
      <div className="botones-fila">
        <button className="btn btn-borde btn-chico" onClick={() => guardar('EN_PROCESO')}>
          En proceso
        </button>
        <button className="btn btn-primario btn-chico" onClick={() => guardar('ATENDIDA')}>
          Marcar atendida
        </button>
      </div>
    </li>
  )
}

function Solicitudes({ token, locales, onGestionar }) {
  const [filtro, setFiltro] = useState({ estado: '', tipo: '' })
  const r = useDatos(() => adminGet('/solicitudes', token, filtro), [token, filtro.estado, filtro.tipo])
  return (
    <>
      <div className="filtros filtros-admin">
        <label>
          Tipo
          <select value={filtro.tipo} onChange={(e) => setFiltro({ ...filtro, tipo: e.target.value })}>
            <option value="">Todos</option>
            {Object.entries(TIPOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label>
          Estado
          <select value={filtro.estado} onChange={(e) => setFiltro({ ...filtro, estado: e.target.value })}>
            <option value="">Todos</option>
            <option value="PENDIENTE">Pendiente</option>
            <option value="EN_PROCESO">En proceso</option>
            <option value="ATENDIDA">Atendida</option>
          </select>
        </label>
      </div>
      <Cargando estado={r} />
      {r.datos && r.datos.length === 0 && <div className="panel"><p>No hay solicitudes con ese filtro.</p></div>}
      <ul className="lista-simple">
        {(r.datos || []).map((s) => (
          <Solicitud key={`${s.id}-${s.estado}`} s={s} token={token} onCambio={r.recargar} onGestionar={onGestionar} />
        ))}
      </ul>
      {locales.length > 0 && (
        <>
          <h3 className="subtitulo">Registradas sin conexión (solo en esta pantalla)</h3>
          <ul className="lista-simple">
            {locales.map((c) => (
              <li className="panel notificacion" key={c.id}>
                <span>
                  <strong>{TIPOS[c.tipo] || c.tipo}</strong> · {c.nombre}: {c.mensaje}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}

/* ---------------- Usuarios (cuentas de clientes) ---------------- */
const fechaHora = (marca) => (marca ? `${fechaDe(marca)} ${horaDe(marca)}` : '—')

function Usuarios({ token }) {
  const [texto, setTexto] = useState('')
  const [buscar, setBuscar] = useState('')
  const r = useDatos(() => adminGet('/usuarios', token, { texto: buscar }), [token, buscar])
  return (
    <>
      <div className="aviso">
        Cuentas creadas por los clientes (al reservar o en «Pasajero frecuente»). Las contraseñas se guardan cifradas:
        nadie puede verlas, pero puedes <strong>restablecer</strong> una y entregar la clave temporal al cliente.
      </div>
      <form
        className="filtros filtros-admin"
        onSubmit={(e) => {
          e.preventDefault()
          setBuscar(texto.trim())
        }}
      >
        <label>
          Buscar usuario, nombre, documento, celular o correo
          <input value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={60} />
        </label>
        <button className="btn btn-primario btn-chico" type="submit">
          Buscar
        </button>
      </form>
      <Cargando estado={r} />
      {r.datos && r.datos.length === 0 && (
        <div className="panel">
          <p>No hay usuarios{buscar ? ' con esa búsqueda' : ' registrados todavía'}.</p>
        </div>
      )}
      {r.datos && r.datos.length > 0 && (
        <div className="tabla-scroll">
          <table className="tabla-admin">
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Nombre y documento</th>
                <th>Contacto</th>
                <th>Estado</th>
                <th>Reservas</th>
                <th>Creado / último acceso</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {r.datos.map((u) => (
                <FilaUsuario key={u.id} u={u} token={token} onCambio={r.recargar} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

function FilaUsuario({ u, token, onCambio }) {
  const [editando, setEditando] = useState(false)
  const [form, setForm] = useState({ nombre: u.nombre, celular: u.celular || '', correo: u.correo || '' })
  const [mensaje, setMensaje] = useState(null) // { tipo: 'ok' | 'error', texto }
  const [ocupado, setOcupado] = useState(false)

  async function ejecutar(fn) {
    setOcupado(true)
    setMensaje(null)
    try {
      await fn()
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.status ? err.message : 'No se pudo conectar con el servidor.' })
    } finally {
      setOcupado(false)
    }
  }

  const guardar = (e) => {
    e.preventDefault()
    ejecutar(async () => {
      await adminPatch(`/usuarios/${u.id}`, token, form)
      setEditando(false)
      onCambio()
    })
  }

  const cambiarEstado = () =>
    ejecutar(async () => {
      await adminPatch(`/usuarios/${u.id}`, token, { estado: u.estado === 'ACTIVO' ? 'BLOQUEADO' : 'ACTIVO' })
      onCambio()
    })

  const restablecer = () => {
    if (!window.confirm(`¿Generar una nueva contraseña temporal para «${u.usuario}»? La actual dejará de funcionar.`)) return
    ejecutar(async () => {
      const r = await adminPost(`/usuarios/${u.id}/clave`, token, {})
      setMensaje({
        tipo: 'ok',
        texto: `Clave temporal de ${r.usuario}: ${r.claveTemporal} (anótala, solo se muestra esta vez).`,
      })
    })
  }

  return (
    <tr>
      <td>
        <strong>{u.usuario}</strong>
      </td>
      <td>
        {editando ? (
          <form id={`editar-${u.id}`} onSubmit={guardar}>
            <label className="campo">
              Nombre
              <input value={form.nombre} maxLength={100} onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
            </label>
          </form>
        ) : (
          u.nombre
        )}
        <br />
        <span className="texto-suave">Doc. {u.documento}</span>
      </td>
      <td>
        {editando ? (
          <>
            <label className="campo">
              Celular
              <input
                form={`editar-${u.id}`}
                value={form.celular}
                inputMode="tel"
                maxLength={9}
                onChange={(e) => setForm({ ...form, celular: e.target.value.replace(/\D/g, '') })}
              />
            </label>
            <label className="campo">
              Correo
              <input
                form={`editar-${u.id}`}
                type="email"
                value={form.correo}
                maxLength={120}
                onChange={(e) => setForm({ ...form, correo: e.target.value })}
              />
            </label>
          </>
        ) : (
          <>
            {u.celular && <div>📱 {u.celular}</div>}
            {u.correo && <div>✉️ {u.correo}</div>}
          </>
        )}
      </td>
      <td>
        <Estado valor={u.estado} />
      </td>
      <td>{u.reservas}</td>
      <td>
        {fechaHora(u.creado)}
        <br />
        <span className="texto-suave">{u.ultimo_acceso ? fechaHora(u.ultimo_acceso) : 'Nunca entró'}</span>
      </td>
      <td>
        <div className="acciones">
          {editando ? (
            <>
              <button key="guardar" className="btn btn-primario btn-chico" type="submit" form={`editar-${u.id}`} disabled={ocupado}>
                Guardar
              </button>
              <button
                key="cancelar"
                className="btn btn-borde btn-chico"
                type="button"
                onClick={() => {
                  setEditando(false)
                  setForm({ nombre: u.nombre, celular: u.celular || '', correo: u.correo || '' })
                }}
              >
                Cancelar
              </button>
            </>
          ) : (
            <>
              <button key="editar" type="button" className="btn btn-borde btn-chico" onClick={() => setEditando(true)} disabled={ocupado}>
                Editar
              </button>
              <button key="estado" type="button" className="btn btn-borde btn-chico" onClick={cambiarEstado} disabled={ocupado}>
                {u.estado === 'ACTIVO' ? 'Bloquear' : 'Activar'}
              </button>
              <button key="clave" type="button" className="btn btn-borde btn-chico" onClick={restablecer} disabled={ocupado}>
                Restablecer contraseña
              </button>
            </>
          )}
        </div>
        {mensaje && (
          <div className={`aviso ${mensaje.tipo === 'error' ? 'aviso-rojo' : ''}`} role="status">
            {mensaje.texto}
          </div>
        )}
      </td>
    </tr>
  )
}

/* ---------------- Antifraude ---------------- */
function Fraude({ token }) {
  const r = useDatos(() => adminGet('/fraude/intentos', token), [token])
  return (
    <>
      <div className="aviso">
        Puntuación de riesgo de demostración: más de 3 intentos por IP en 10 min (+20) o más de 5 (+40), 2 o más
        intentos en 1 minuto (+30), país distinto de Perú (+15) o sospechoso (+45), monto mayor a S/ 800 (+10).
        Desde 70 puntos el pago queda <strong>en revisión manual</strong> en «Reservas y pagos».
      </div>
      <button className="btn btn-borde btn-chico" onClick={r.recargar}>
        Actualizar
      </button>
      <Cargando estado={r} />
      {r.datos && r.datos.length === 0 && <div className="panel"><p>Aún no hay intentos de pago.</p></div>}
      {r.datos && r.datos.length > 0 && (
        <div className="tabla-scroll">
          <table className="tabla-admin">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>IP</th>
                <th>DNI</th>
                <th>País</th>
                <th>Método</th>
                <th>Puntaje</th>
                <th>Resultado</th>
              </tr>
            </thead>
            <tbody>
              {r.datos.map((i) => (
                <tr key={i.id}>
                  <td>
                    {fechaDe(i.fecha)} {i.fecha.slice(11, 19)}
                  </td>
                  <td>{i.ip}</td>
                  <td>{i.documento || '—'}</td>
                  <td>{i.pais || '—'}</td>
                  <td>{nombreMetodo(i.metodo)}</td>
                  <td>{i.risk_score ?? '—'}</td>
                  <td>
                    <Estado valor={i.resultado} /> {i.boleta || ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

/* ---------------- Noticias (en memoria, como antes) ---------------- */
function Noticias({ noticias, setNoticias }) {
  const [titulo, setTitulo] = useState('')
  const [error, setError] = useState('')
  function agregar(event) {
    event.preventDefault()
    if (titulo.trim().length < 3) return setError('El título debe tener al menos 3 caracteres.')
    setNoticias([...noticias, { id: Date.now(), titulo: titulo.trim() }])
    setTitulo('')
    setError('')
  }
  return (
    <>
      <form className="panel formulario" onSubmit={agregar} noValidate>
        <label className="campo">
          Título del artículo (ficticio)
          <input className={error ? 'invalido' : ''} value={titulo} onChange={(e) => setTitulo(e.target.value)} />
          {error && <p className="error-campo">{error}</p>}
        </label>
        <div>
          <button className="btn btn-primario" type="submit">
            Agregar noticia
          </button>
        </div>
      </form>
      <ul className="lista-simple">
        {noticias.map((n) => (
          <li key={n.id} className="panel notificacion">
            <span>{n.titulo}</span>
            <button className="btn btn-borde btn-chico" onClick={() => setNoticias(noticias.filter((x) => x.id !== n.id))}>
              Eliminar
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}

/* ---------------- Panel ---------------- */
export function Admin({ noticias, setNoticias, consultasLocales }) {
  const [sesion, setSesion] = useState(() => {
    try {
      const s = JSON.parse(sessionStorage.getItem(CLAVE_SESION))
      return s && new Date(s.expira) > new Date() ? s : null
    } catch {
      return null
    }
  })
  const [pestana, setPestana] = useState('resumen')
  const [gestionar, setGestionar] = useState('') // código de reserva abierto desde una solicitud
  const [rutaViajes, setRutaViajes] = useState(null) // { origen, destino } elegida desde «Rutas»

  function entrar(datos) {
    sessionStorage.setItem(CLAVE_SESION, JSON.stringify(datos))
    setSesion(datos)
  }
  function salir() {
    sessionStorage.removeItem(CLAVE_SESION)
    setSesion(null)
  }

  // Si la sesión venció o el servidor se reinició, se vuelve a pedir el acceso.
  useEffect(() => {
    if (!sesion) return
    adminGet('/sesion', sesion.token).catch((err) => {
      if (err.status === 401) salir()
    })
  }, [sesion])

  if (!sesion) return <Acceso onEntrar={entrar} />

  return (
    <section className="pagina">
      <div className="admin-cabecera">
        <h1>Panel de administración</h1>
        <span>
          Rol: <strong>ADMIN</strong> · {sesion.usuario}{' '}
          <button className="btn btn-borde btn-chico" onClick={salir}>
            Cerrar sesión
          </button>
        </span>
      </div>
      <div className="aviso">Datos de la base de demostración. Los pagos son simulados: confirmar o rechazar no mueve dinero.</div>
      <div className="pestanas" role="tablist" aria-label="Secciones del panel">
        {PESTANAS.map((p) => (
          <button
            key={p.id}
            role="tab"
            aria-selected={pestana === p.id}
            className={pestana === p.id ? 'pestana activa' : 'pestana'}
            onClick={() => setPestana(p.id)}
          >
            {p.texto}
          </button>
        ))}
      </div>
      {pestana === 'resumen' && <Resumen token={sesion.token} irA={setPestana} />}
      {pestana === 'reservas' && <Reservas token={sesion.token} />}
      {pestana === 'viajes' && (
        <Viajes
          key={`${gestionar}|${rutaViajes?.origen}|${rutaViajes?.destino}`}
          token={sesion.token}
          codigoInicial={gestionar}
          filtroInicial={rutaViajes}
        />
      )}
      {pestana === 'rutas' && (
        <Rutas
          token={sesion.token}
          onVerViajes={(r) => {
            setGestionar('')
            setRutaViajes({ origen: r.origen, destino: r.destino })
            setPestana('viajes')
          }}
        />
      )}
      {pestana === 'solicitudes' && (
        <Solicitudes
          token={sesion.token}
          locales={consultasLocales}
          onGestionar={(codigo) => {
            setRutaViajes(null)
            setGestionar(codigo)
            setPestana('viajes')
          }}
        />
      )}
      {pestana === 'usuarios' && <Usuarios token={sesion.token} />}
      {pestana === 'fraude' && <Fraude token={sesion.token} />}
      {pestana === 'noticias' && <Noticias noticias={noticias} setNoticias={setNoticias} />}
    </section>
  )
}
