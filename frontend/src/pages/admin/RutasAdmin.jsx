// Panel de administrador: rutas. Agregar una ruta (con ciudades existentes o una nueva),
// pausarla indicando el motivo, reanudarla, quitarla y restaurarla.
import { useEffect, useState } from 'react'
import { adminGet, adminPost, fechaDe, horaDe, useCiudades, olvidarCiudades } from '../../api'

const MAXIMO_EN_PANTALLA = 120
const ESTADOS = {
  ACTIVA: { texto: 'Activa', clase: 'estado-ok' },
  PAUSADA: { texto: 'Pausada', clase: 'estado-revision' },
  RETIRADA: { texto: 'Quitada', clase: 'estado-mal' },
}
const FORM_INICIAL = {
  origen: '',
  departamentoOrigen: '',
  destino: '',
  departamentoDestino: '',
  duracionHoras: '',
  distanciaKm: '',
  frecuencia: 'BAJA',
  regreso: true,
}

const existe = (ciudades, nombre) => ciudades.some((c) => c.toLowerCase() === nombre.trim().toLowerCase())

export function Rutas({ token, onVerViajes }) {
  const [filtro, setFiltro] = useState({ texto: '', estado: '' })
  const [buscar, setBuscar] = useState(filtro)
  const [version, setVersion] = useState(0)
  const [estado, setEstado] = useState({ cargando: true, datos: null, error: '' })
  const [mensaje, setMensaje] = useState(null) // { tipo: 'ok' | 'error', texto }

  useEffect(() => {
    let activo = true
    adminGet('/rutas', token, buscar)
      .then((datos) => activo && setEstado({ cargando: false, datos, error: '' }))
      .catch((err) => activo && setEstado({ cargando: false, datos: null, error: err.message }))
    return () => {
      activo = false
    }
  }, [token, buscar, version])

  const recargar = (texto, tipo = 'ok') => {
    if (texto) setMensaje({ tipo, texto })
    setVersion((v) => v + 1)
  }

  const lista = estado.datos || []
  return (
    <>
      <div className="aviso">
        Una ruta <strong>pausada</strong> no vende pasajes: quien la busque verá el motivo. Las reservas que ya existen se
        mantienen (puedes cambiarles la fecha o registrar la devolución en «Viajes y unidades»). Al{' '}
        <strong>quitar</strong> una ruta desaparece de la venta y se anulan sus salidas futuras; el historial se conserva
        y se puede restaurar.
      </div>

      <NuevaRuta token={token} onCreada={(texto) => recargar(texto)} />

      <form
        className="filtros filtros-admin"
        onSubmit={(e) => {
          e.preventDefault()
          setMensaje(null)
          setBuscar({ ...filtro, texto: filtro.texto.trim() })
        }}
      >
        <label>
          Buscar ciudad
          <input value={filtro.texto} maxLength={60} onChange={(e) => setFiltro({ ...filtro, texto: e.target.value })} />
        </label>
        <label>
          Estado
          <select value={filtro.estado} onChange={(e) => setFiltro({ ...filtro, estado: e.target.value })}>
            <option value="">Activas y pausadas</option>
            <option value="ACTIVA">Activas</option>
            <option value="PAUSADA">Pausadas</option>
            <option value="RETIRADA">Quitadas</option>
          </select>
        </label>
        <button className="btn btn-primario btn-chico" type="submit">
          Ver
        </button>
      </form>

      {mensaje && (
        <div className={`aviso ${mensaje.tipo === 'error' ? 'aviso-rojo' : ''}`} role="status">
          {mensaje.texto}
        </div>
      )}
      {estado.cargando && !estado.datos && <p>Cargando…</p>}
      {estado.error && <div className="aviso aviso-rojo">{estado.error}</div>}
      {estado.datos && (
        <p className="texto-suave">
          {lista.length} ruta(s)
          {lista.length > MAXIMO_EN_PANTALLA ? ` · se muestran ${MAXIMO_EN_PANTALLA}: usa el buscador para encontrar otras` : ''}.
        </p>
      )}
      {lista.length > 0 && (
        <div className="tabla-scroll">
          <table className="tabla-admin tabla-rutas">
            <thead>
              <tr>
                <th>Ruta</th>
                <th>Estado</th>
                <th>Frecuencia</th>
                <th>Duración</th>
                <th>Reservas futuras</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {lista.slice(0, MAXIMO_EN_PANTALLA).map((r) => (
                <FilaRuta
                  key={`${r.id}-${r.estado}-${r.reservas_futuras}`} // si cambian los datos, la fila se limpia
                  r={r}
                  token={token}
                  onCambio={recargar}
                  onVerViajes={onVerViajes}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

function NuevaRuta({ token, onCreada }) {
  const { ciudades } = useCiudades()
  const [abierto, setAbierto] = useState(false)
  const [form, setForm] = useState(FORM_INICIAL)
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const cambiar = (c) => setForm({ ...form, ...c })
  const origenNuevo = form.origen.trim() && !existe(ciudades, form.origen)
  const destinoNuevo = form.destino.trim() && !existe(ciudades, form.destino)

  async function guardar(event) {
    event.preventDefault()
    setError('')
    if (!form.origen.trim() || !form.destino.trim()) return setError('Indica el origen y el destino.')
    if ((origenNuevo && !form.departamentoOrigen.trim()) || (destinoNuevo && !form.departamentoDestino.trim()))
      return setError('Para una ciudad nueva indica su departamento.')
    setEnviando(true)
    try {
      const r = await adminPost('/rutas', token, {
        ...form,
        duracionHoras: Number(form.duracionHoras),
        departamentoOrigen: origenNuevo ? form.departamentoOrigen : '',
        departamentoDestino: destinoNuevo ? form.departamentoDestino : '',
      })
      if (r.ciudadesNuevas.length) olvidarCiudades() // las listas de ciudades se vuelven a pedir
      const nombres = r.rutas.map((x) => `${x.origen} → ${x.destino}`).join(' y ')
      onCreada(
        `Ruta ${nombres} agregada.` +
          (r.ciudadesNuevas.length ? ` Ciudad nueva: ${r.ciudadesNuevas.join(', ')}.` : '') +
          (r.regresoExistia ? ' La ruta de regreso ya existía.' : '')
      )
      setForm(FORM_INICIAL)
      setAbierto(false)
    } catch (err) {
      setError(err.status ? err.message : 'No se pudo conectar con el servidor.')
    } finally {
      setEnviando(false)
    }
  }

  if (!abierto)
    return (
      <div className="botones-fila">
        <button className="btn btn-primario" type="button" onClick={() => setAbierto(true)}>
          + Agregar ruta
        </button>
      </div>
    )

  return (
    <form className="panel formulario nueva-ruta" onSubmit={guardar} noValidate aria-labelledby="titulo-nueva-ruta">
      <h3 id="titulo-nueva-ruta">Agregar ruta</h3>
      <p className="texto-suave">
        Elige ciudades de la lista o escribe una ciudad nueva (se crea con su terminal). Las salidas se generan solas
        desde hoy hasta 3 meses.
      </p>
      <datalist id="lista-ciudades">
        {ciudades.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      <div className="nueva-ruta-grilla">
        <label className="campo">
          Origen
          <input list="lista-ciudades" value={form.origen} maxLength={60} onChange={(e) => cambiar({ origen: e.target.value })} />
        </label>
        {origenNuevo && (
          <label className="campo">
            Departamento de {form.origen.trim()} (ciudad nueva)
            <input value={form.departamentoOrigen} maxLength={60} onChange={(e) => cambiar({ departamentoOrigen: e.target.value })} />
          </label>
        )}
        <label className="campo">
          Destino
          <input list="lista-ciudades" value={form.destino} maxLength={60} onChange={(e) => cambiar({ destino: e.target.value })} />
        </label>
        {destinoNuevo && (
          <label className="campo">
            Departamento de {form.destino.trim()} (ciudad nueva)
            <input value={form.departamentoDestino} maxLength={60} onChange={(e) => cambiar({ departamentoDestino: e.target.value })} />
          </label>
        )}
        <label className="campo">
          Duración del viaje (horas)
          <input
            inputMode="numeric"
            value={form.duracionHoras}
            maxLength={2}
            onChange={(e) => cambiar({ duracionHoras: e.target.value.replace(/\D/g, '') })}
          />
        </label>
        <label className="campo">
          Distancia (km, opcional)
          <input
            inputMode="numeric"
            value={form.distanciaKm}
            maxLength={4}
            onChange={(e) => cambiar({ distanciaKm: e.target.value.replace(/\D/g, '') })}
          />
        </label>
        <label className="campo">
          Frecuencia
          <select value={form.frecuencia} onChange={(e) => cambiar({ frecuencia: e.target.value })}>
            <option value="BAJA">Baja: 3 salidas por día</option>
            <option value="ALTA">Alta: 6 salidas por día (+ temporada)</option>
          </select>
        </label>
      </div>
      <label className="check">
        <input type="checkbox" checked={form.regreso} onChange={(e) => cambiar({ regreso: e.target.checked })} />
        Crear también la ruta de regreso
      </label>
      {error && (
        <p className="error-campo" role="alert">
          ⚠️ {error}
        </p>
      )}
      <div className="botones-fila">
        <button className="btn btn-borde" type="button" onClick={() => setAbierto(false)}>
          Cancelar
        </button>
        <button className="btn btn-primario" type="submit" disabled={enviando}>
          {enviando ? 'Guardando…' : 'Guardar ruta'}
        </button>
      </div>
    </form>
  )
}

function FilaRuta({ r, token, onCambio, onVerViajes }) {
  const [formulario, setFormulario] = useState(null) // 'pausar' | 'quitar'
  const [motivo, setMotivo] = useState('')
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const nombre = `${r.origen} → ${r.destino}`
  const e = ESTADOS[r.estado] || { texto: r.estado, clase: '' }

  async function accion(ruta, cuerpo, texto) {
    setOcupado(true)
    setError('')
    try {
      await adminPost(`/rutas/${r.id}/${ruta}`, token, cuerpo)
      onCambio(texto)
    } catch (err) {
      setError(err.status ? err.message : 'No se pudo conectar con el servidor.')
      setOcupado(false)
    }
  }

  function enviar(event) {
    event.preventDefault()
    if (formulario === 'pausar') {
      if (motivo.trim().length < 5) return setError('Indica el motivo de la pausa (mínimo 5 caracteres).')
      accion('pausar', { motivo }, `Ruta ${nombre} pausada.`)
    } else {
      accion('retirar', { motivo }, `Ruta ${nombre} quitada.`)
    }
  }

  return (
    <tr>
      <td>
        <strong>{nombre}</strong>
        <br />
        <span className="texto-suave">
          {r.departamento_origen} → {r.departamento_destino}
        </span>
      </td>
      <td>
        <span className={`etiqueta-estado ${e.clase}`}>{e.texto}</span>
        {r.motivo && <div className="motivo-ruta">Motivo: {r.motivo}</div>}
        {r.estado !== 'ACTIVA' && r.estado_desde && (
          <div className="texto-suave">
            Desde {fechaDe(r.estado_desde)} {horaDe(r.estado_desde)}
          </div>
        )}
      </td>
      <td>
        {r.frecuencia === 'ALTA' ? 'Alta (6/día)' : 'Baja (3/día)'}
        {r.frecuencia_automatica && <div className="texto-suave">automática</div>}
      </td>
      <td>
        {r.duracion_horas ? `${Number(r.duracion_horas)} h` : '14 h (ref.)'}
        {r.distancia_km && <div className="texto-suave">{Number(r.distancia_km)} km</div>}
      </td>
      <td>
        {r.reservas_futuras > 0 ? (
          <button type="button" className="btn-enlace" onClick={() => onVerViajes(r)}>
            {r.reservas_futuras} asiento(s) · ver salidas
          </button>
        ) : (
          '—'
        )}
      </td>
      <td>
        <div className="acciones">
          {r.estado === 'ACTIVA' && (
            <button key="pausar" type="button" className="btn btn-borde btn-chico" disabled={ocupado}
              onClick={() => setFormulario(formulario === 'pausar' ? null : 'pausar')}>
              Pausar
            </button>
          )}
          {r.estado === 'PAUSADA' && (
            <button key="reanudar" type="button" className="btn btn-primario btn-chico" disabled={ocupado}
              onClick={() => accion('reanudar', {}, `Ruta ${nombre} reanudada: vuelve a venderse.`)}>
              Reanudar
            </button>
          )}
          {r.estado !== 'RETIRADA' && (
            <button key="quitar" type="button" className="btn btn-borde btn-chico" disabled={ocupado}
              onClick={() => setFormulario(formulario === 'quitar' ? null : 'quitar')}>
              Quitar
            </button>
          )}
          {r.estado === 'RETIRADA' && (
            <button key="restaurar" type="button" className="btn btn-primario btn-chico" disabled={ocupado}
              onClick={() => accion('reanudar', {}, `Ruta ${nombre} restaurada.`)}>
              Restaurar
            </button>
          )}
        </div>
        {formulario && (
          <form className="form-ruta" onSubmit={enviar}>
            <label className="campo">
              {formulario === 'pausar' ? '¿Por qué se pausa?' : 'Motivo (opcional)'}
              <textarea
                rows="2"
                maxLength={300}
                value={motivo}
                placeholder={formulario === 'pausar' ? 'Ej.: carretera bloqueada por huaico' : ''}
                onChange={(ev) => setMotivo(ev.target.value)}
              />
            </label>
            <div className="acciones">
              <button type="submit" className="btn btn-primario btn-chico" disabled={ocupado}>
                {formulario === 'pausar' ? 'Confirmar pausa' : 'Confirmar: quitar ruta'}
              </button>
              <button type="button" className="btn btn-borde btn-chico" onClick={() => setFormulario(null)}>
                Cancelar
              </button>
            </div>
          </form>
        )}
        {error && (
          <p className="error-campo" role="alert">
            ⚠️ {error}
          </p>
        )}
      </td>
    </tr>
  )
}
