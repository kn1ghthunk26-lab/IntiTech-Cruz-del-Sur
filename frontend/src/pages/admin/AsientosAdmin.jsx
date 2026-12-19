// Panel de administrador: asientos de una salida, vaciar asientos (devoluciones)
// y cambio de fecha. Todo es de demostración: no se mueve dinero real.
import { useCallback, useEffect, useState } from 'react'
import { adminGet, adminPost, fechaDe, horaDe, hoyLocal, fechaMaxima } from '../../api'
import { MapaBus } from '../../components/MapaBus'
import { nombreMetodo } from '../booking/formatos'

const NOMBRE_ESTADO = { PAGADO: 'Pagado', PENDIENTE: 'Pendiente', EN_REVISION: 'En revisión', 'SIN PAGO': 'Sin pago' }

// Buscar una reserva o boleta y abrir su salida
export function BuscarReserva({ token, inicial, onEncontrada }) {
  const [codigo, setCodigo] = useState(inicial || '')
  const [error, setError] = useState('')

  const buscar = useCallback(
    async (valor) => {
      setError('')
      try {
        onEncontrada(await adminGet('/reservas/ubicar', token, { codigo: valor.trim() }))
      } catch (err) {
        setError(err.message)
      }
    },
    [token, onEncontrada]
  )

  // Si se llega desde una solicitud, se busca al abrir
  useEffect(() => {
    if (!inicial) return
    let activo = true
    adminGet('/reservas/ubicar', token, { codigo: inicial.trim() })
      .then((res) => activo && onEncontrada(res))
      .catch((err) => activo && setError(err.message))
    return () => {
      activo = false
    }
  }, [inicial, token, onEncontrada])

  return (
    <form
      className="filtros filtros-admin"
      onSubmit={(e) => {
        e.preventDefault()
        buscar(codigo)
      }}
    >
      <label>
        N.º de reserva o boleta (cambios y devoluciones)
        <input value={codigo} placeholder="RES-… o B001-…" maxLength={30} onChange={(e) => setCodigo(e.target.value)} />
      </label>
      <button className="btn btn-primario btn-chico" type="submit">
        Abrir reserva
      </button>
      {error && <p className="error-campo">{error}</p>}
    </form>
  )
}

export function AsientosViaje({ token, viajeId, resaltar = [], onCerrar, onCambio }) {
  const [estado, setEstado] = useState({ cargando: true, datos: null, error: '' })
  const [version, setVersion] = useState(0)
  const [elegido, setElegido] = useState(null)
  const [mensaje, setMensaje] = useState(null) // { tipo: 'ok' | 'error', texto }

  useEffect(() => {
    let activo = true
    adminGet(`/viajes/${viajeId}/asientos`, token)
      .then((datos) => activo && setEstado({ cargando: false, datos, error: '' }))
      .catch((err) => activo && setEstado({ cargando: false, datos: null, error: err.message }))
    return () => {
      activo = false
    }
  }, [token, viajeId, version])

  const recargar = () => {
    setVersion((v) => v + 1)
    onCambio?.()
  }

  if (estado.cargando && !estado.datos) return <div className="panel">Cargando asientos…</div>
  if (estado.error) return <div className="aviso aviso-rojo">{estado.error}</div>

  const { viaje, asientos } = estado.datos
  const seleccionado = asientos.find((a) => a.numero === elegido)

  function boton(n) {
    const a = asientos.find((x) => x.numero === n)
    const clases = ['asiento']
    if (a.ocupado) clases.push(a.ocupante.tipo === 'RESERVA' ? 'cliente' : 'ocupado')
    if (resaltar.includes(n)) clases.push('resaltado')
    if (elegido === n) clases.push('elegido')
    const quien = a.ocupado
      ? a.ocupante.tipo === 'RESERVA'
        ? `, ${a.ocupante.nombre}`
        : ', ocupado (demostración)'
      : ', libre'
    return (
      <button
        key={n}
        type="button"
        className={clases.join(' ')}
        aria-pressed={elegido === n}
        aria-label={`Asiento ${n}${quien}`}
        title={a.ocupado ? a.ocupante.nombre : 'Libre'}
        disabled={!a.ocupado}
        onClick={() => {
          setMensaje(null)
          setElegido(elegido === n ? null : n)
        }}
      >
        {n}
      </button>
    )
  }

  return (
    <section className="panel asientos-admin" aria-label={`Asientos de la salida ${viaje.origen} → ${viaje.destino}`}>
      <div className="asientos-admin-cabecera">
        <div>
          <h3>
            {viaje.origen} → {viaje.destino} · {fechaDe(viaje.salida)} {horaDe(viaje.salida)}
          </h3>
          <p className="texto-suave">
            {viaje.placa} · {viaje.servicio} ·{' '}
            <strong data-testid="ocupacion-admin">
              {viaje.ocupados} ocupados, {viaje.libres} libre{viaje.libres === 1 ? '' : 's'}
            </strong>
            {viaje.ya_salio && <span className="etiqueta-estado estado-revision">YA SALIÓ</span>}
          </p>
        </div>
        <button type="button" className="btn btn-borde btn-chico" onClick={onCerrar}>
          Cerrar
        </button>
      </div>

      <div className="leyenda">
        <span className="chip">☐ Libre</span>
        <span className="chip">
          <span className="muestra-cliente" aria-hidden="true" /> Reserva de cliente
        </span>
        <span className="chip">▨ Ocupado (demostración)</span>
      </div>
      <p className="texto-suave">Toca un asiento ocupado para ver quién lo tiene y vaciarlo o cambiar la fecha.</p>

      <div className="asientos-admin-cuerpo">
        <MapaBus asientos={asientos} servicio={viaje.servicio} boton={boton} />
        {seleccionado && (
          <DetalleAsiento
            key={seleccionado.numero}
            token={token}
            viaje={viaje}
            asiento={seleccionado}
            onHecho={(texto) => {
              setElegido(null)
              setMensaje({ tipo: 'ok', texto })
              recargar()
            }}
            onError={(texto) => setMensaje({ tipo: 'error', texto })}
          />
        )}
      </div>
      {mensaje && (
        <div className={`aviso ${mensaje.tipo === 'error' ? 'aviso-rojo' : ''}`} role="status">
          {mensaje.texto}
        </div>
      )}
    </section>
  )
}

function DetalleAsiento({ token, viaje, asiento, onHecho, onError }) {
  const o = asiento.ocupante
  const [cambiando, setCambiando] = useState(false)
  const [ocupado, setOcupado] = useState(false)

  async function vaciar(devolucion) {
    const texto = devolucion
      ? `¿Registrar la devolución de la reserva ${o.reserva}? Se liberan todos sus asientos y el pago queda CANCELADO (simulado).`
      : `¿Vaciar el asiento ${asiento.numero}? Quedará libre para la venta.`
    if (!window.confirm(texto)) return
    setOcupado(true)
    try {
      const r = await adminPost(`/viajes/${viaje.id}/asientos/${asiento.numero}/vaciar`, token, { devolucion })
      onHecho(
        devolucion
          ? `Devolución registrada: se liberaron los asientos ${r.liberados.join(', ')}.`
          : `Asiento ${r.liberados.join(', ')} vaciado.`
      )
    } catch (err) {
      onError(err.message)
    } finally {
      setOcupado(false)
    }
  }

  return (
    <div className="detalle-asiento" data-testid="detalle-asiento">
      <h4>Asiento {asiento.numero}</h4>
      {o.tipo === 'RESERVA' ? (
        <dl className="resumen">
          <dt>Pasajero</dt>
          <dd>{o.nombre}</dd>
          <dt>Documento</dt>
          <dd>{o.documento}</dd>
          {(o.celular || o.correo) && (
            <>
              <dt>Contacto</dt>
              <dd>{[o.celular && `📱 ${o.celular}`, o.correo && `✉️ ${o.correo}`].filter(Boolean).join(' · ')}</dd>
            </>
          )}
          <dt>Reserva</dt>
          <dd>
            {o.reserva}
            {o.boleta ? ` · Boleta ${o.boleta}` : ''}
          </dd>
          <dt>Pago</dt>
          <dd>
            {NOMBRE_ESTADO[o.estadoPago] || o.estadoPago}
            {o.metodo ? ` · ${nombreMetodo(o.metodo)}` : ''}
          </dd>
        </dl>
      ) : (
        <p>{o.nombre} (asiento ocupado de prueba).</p>
      )}

      <div className="acciones">
        <button className="btn btn-borde btn-chico" disabled={ocupado} onClick={() => vaciar(false)}>
          Vaciar asiento
        </button>
        {o.tipo === 'RESERVA' && (
          <>
            <button className="btn btn-borde btn-chico" disabled={ocupado} onClick={() => vaciar(true)}>
              Devolución (toda la reserva)
            </button>
            <button className="btn btn-primario btn-chico" disabled={ocupado} onClick={() => setCambiando(!cambiando)}>
              Cambiar fecha
            </button>
          </>
        )}
      </div>
      {cambiando && <CambioFecha token={token} viaje={viaje} asiento={asiento} onHecho={onHecho} onError={onError} />}
    </div>
  )
}

function CambioFecha({ token, viaje, asiento, onHecho, onError }) {
  const minimo = hoyLocal()
  const [fecha, setFecha] = useState(minimo)
  const [salidas, setSalidas] = useState(null)
  const [destino, setDestino] = useState('')
  const [moviendo, setMoviendo] = useState(false)
  const [errorSalidas, setErrorSalidas] = useState('')

  useEffect(() => {
    let activo = true
    adminGet('/viajes', token, { fecha, origen: viaje.origen, destino: viaje.destino })
      .then((lista) => activo && setSalidas(lista.filter((v) => v.vendible && v.id !== viaje.id)))
      .catch((err) => {
        if (!activo) return
        setSalidas([])
        setErrorSalidas(err.message)
      })
    return () => {
      activo = false
    }
  }, [token, fecha, viaje.id, viaje.origen, viaje.destino])

  async function mover(event) {
    event.preventDefault()
    if (!destino) return
    setMoviendo(true)
    try {
      const r = await adminPost(`/viajes/${viaje.id}/asientos/${asiento.numero}/cambiar-fecha`, token, {
        nuevoViajeId: destino,
      })
      onHecho(
        `Fecha cambiada: la reserva pasó a la salida del ${fechaDe(r.salida)} a las ${horaDe(r.salida)}, ` +
          `asiento(s) ${r.asientos.join(', ')} (antes ${r.antes.join(', ')}). El monto no cambia (simulado).`
      )
    } catch (err) {
      onError(err.message)
    } finally {
      setMoviendo(false)
    }
  }

  return (
    <form className="cambio-fecha" onSubmit={mover}>
      <p className="texto-suave">
        Se mueve toda la reserva a otra salida {viaje.origen} → {viaje.destino}. Se intenta conservar los mismos asientos.
      </p>
      <label className="campo">
        Nueva fecha
        <input type="date" value={fecha} min={minimo} max={fechaMaxima()} onChange={(e) => {
            setFecha(e.target.value)
            setSalidas(null)
            setDestino('')
            setErrorSalidas('')
          }}
        />
      </label>
      <label className="campo">
        Nueva salida
        <select value={destino} onChange={(e) => setDestino(e.target.value)} disabled={!salidas}>
          <option value="">{salidas ? (salidas.length ? 'Elige una salida' : 'No hay salidas disponibles') : 'Cargando…'}</option>
          {(salidas || []).map((v) => (
            <option key={v.id} value={v.id} disabled={v.capacidad - v.ocupados < 1}>
              {horaDe(v.salida)} · {v.servicio} · {v.capacidad - v.ocupados} libres
            </option>
          ))}
        </select>
      </label>
      {errorSalidas && <p className="error-campo">{errorSalidas}</p>}
      <button className="btn btn-primario btn-chico" type="submit" disabled={!destino || moviendo}>
        {moviendo ? 'Moviendo…' : 'Mover reserva'}
      </button>
    </form>
  )
}
