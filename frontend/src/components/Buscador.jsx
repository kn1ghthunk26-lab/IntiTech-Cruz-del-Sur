import { useId, useState } from 'react'
import { useCiudades, hoyLocal, fechaEn, fechaMaxima, normalizar } from '../api'
import { REGIONES } from '../data'

const REGION_DE = Object.fromEntries([
  ['Lima', 'Costa Central'],
  ...REGIONES.flatMap((r) => r.ciudades.map((c) => [c.nombre, r.nombre])),
])

// Para buscar: sin tildes ni mayúsculas, y z/s iguales ("cuzco" encuentra "Cusco")
const clave = (t) => normalizar(t).replace(/z/g, 's')

// Ciudad escrita -> nombre oficial de la lista (sin importar tildes ni mayúsculas)
const coincidencia = (texto, ciudades) => ciudades.find((c) => normalizar(c) === normalizar(texto)) || ''

/* Campo con sugerencias: se escribe el destino y se elige de la lista. */
function CampoCiudad({ etiqueta, icono, valor, onCambio, ciudades, placeholder, invalido }) {
  const id = useId()
  const [texto, setTexto] = useState(valor)
  const [abierto, setAbierto] = useState(false)
  const [activo, setActivo] = useState(0)
  const [ultimoValor, setUltimoValor] = useState(valor)

  // Si el valor cambia desde fuera (botón de intercambio, "Simular viaje"), se actualiza el texto.
  if (valor !== ultimoValor) {
    setUltimoValor(valor)
    setTexto(valor)
  }

  const filtro = clave(texto)
  const opciones = (filtro && filtro !== clave(valor)
    ? ciudades.filter((c) => clave(c).includes(filtro) || clave(REGION_DE[c]).includes(filtro))
    : ciudades
  )

  function elegir(ciudad) {
    setTexto(ciudad)
    setUltimoValor(ciudad)
    onCambio(ciudad)
    setAbierto(false)
  }

  function teclado(e) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setAbierto(true)
      setActivo((a) => Math.min(a + 1, opciones.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActivo((a) => Math.max(a - 1, 0))
    } else if (e.key === 'Enter' && abierto && opciones[activo]) {
      e.preventDefault()
      elegir(opciones[activo])
    } else if (e.key === 'Escape') {
      setAbierto(false)
    }
  }

  function salir() {
    // Se espera un instante para que el clic en una sugerencia llegue antes de cerrar.
    setTimeout(() => {
      setAbierto(false)
      // Ciudad exacta, o la única sugerencia que coincide; si no, el campo queda vacío.
      const exacta = coincidencia(texto, ciudades) || (filtro && opciones.length === 1 ? opciones[0] : '')
      if (exacta) elegir(exacta)
      else onCambio('')
    }, 120)
  }

  return (
    <div className={`campo-ciudad${invalido ? ' invalido' : ''}`}>
      <label htmlFor={`${id}-entrada`}>{etiqueta}</label>
      <div className="campo-ciudad-entrada">
        <span className="campo-icono" aria-hidden="true">{icono}</span>
        <input
          id={`${id}-entrada`}
          role="combobox"
          aria-expanded={abierto}
          aria-controls={`${id}-lista`}
          aria-autocomplete="list"
          aria-activedescendant={abierto && opciones[activo] ? `${id}-op-${activo}` : undefined}
          autoComplete="off"
          placeholder={placeholder}
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value)
            setAbierto(true)
            setActivo(0)
          }}
          onFocus={(e) => {
            e.target.select()
            setAbierto(true)
          }}
          onBlur={salir}
          onKeyDown={teclado}
        />
        <button
          type="button"
          className="campo-flecha"
          tabIndex={-1}
          aria-label={`Ver todas las ciudades de ${etiqueta.toLowerCase()}`}
          onMouseDown={(e) => {
            // Abre la lista completa sin perder el foco del campo
            e.preventDefault()
            const entrada = document.getElementById(`${id}-entrada`)
            if (abierto) {
              setAbierto(false)
            } else {
              entrada.focus()
              setAbierto(true)
            }
          }}
        >
          ▾
        </button>
      </div>
      {abierto && (
        <ul className="sugerencias" id={`${id}-lista`} role="listbox" aria-label={etiqueta}>
          {opciones.length === 0 && <li className="sugerencia vacia">Sin coincidencias</li>}
          {opciones.map((c, i) => (
            <li
              key={c}
              id={`${id}-op-${i}`}
              role="option"
              aria-selected={i === activo}
              className={i === activo ? 'sugerencia activa' : 'sugerencia'}
              onMouseEnter={() => setActivo(i)}
              onMouseDown={(e) => {
                e.preventDefault()
                elegir(c)
              }}
            >
              <strong>{c}</strong>
              <span>{REGION_DE[c] || 'Perú'}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function Buscador({ busqueda, setBusqueda, onBuscar }) {
  const [error, setError] = useState('')
  const [elegirFecha, setElegirFecha] = useState(false)
  const { ciudades } = useCiudades()
  const hoy = hoyLocal()
  const manana = fechaEn(1)
  const maximo = fechaMaxima() // se reserva hasta 3 meses adelante

  // Actualización funcional: evita pisar cambios hechos un instante antes (p. ej. al salir del campo)
  const cambiar = (cambios) => setBusqueda((previa) => ({ ...previa, ...cambios }))
  const chip = busqueda.fecha === hoy ? 'hoy' : busqueda.fecha === manana ? 'manana' : busqueda.fecha || elegirFecha ? 'elegir' : ''

  function intercambiar() {
    setBusqueda((p) => ({ ...p, origen: p.destino, destino: p.origen }))
  }

  function enviar(event) {
    event.preventDefault()
    if (!busqueda.origen) return setError('Escribe y elige una ciudad de origen de la lista.')
    if (!busqueda.destino) return setError('Escribe y elige el destino al que quieres viajar.')
    if (busqueda.destino === busqueda.origen) return setError('El origen y el destino deben ser distintos.')
    if (busqueda.fecha && busqueda.fecha < hoy) return setError('Esa fecha ya pasó: elige hoy o una fecha futura.')
    if (busqueda.fecha && maximo && busqueda.fecha > maximo) return setError('Solo se puede reservar hasta 3 meses desde hoy.')
    setError('')
    if (!busqueda.fecha) cambiar({ fecha: hoy })
    onBuscar()
  }

  return (
    <form className="buscador buscador-nuevo" onSubmit={enviar} noValidate aria-label="Buscar viajes">
      <div className="buscador-ruta">
        <CampoCiudad
          etiqueta="Origen"
          icono="●"
          placeholder="Buscar origen"
          valor={busqueda.origen}
          ciudades={ciudades}
          invalido={error && !busqueda.origen}
          onCambio={(c) => cambiar({ origen: c })}
        />
        <button type="button" className="btn-intercambio" onClick={intercambiar} aria-label="Intercambiar origen y destino">
          ⇄
        </button>
        <CampoCiudad
          etiqueta="Destino"
          icono="◎"
          placeholder="Buscar destino"
          valor={busqueda.destino}
          ciudades={ciudades}
          invalido={error && !busqueda.destino}
          onCambio={(c) => cambiar({ destino: c })}
        />
      </div>

      <fieldset className="buscador-fecha">
        <legend>¿Cuándo viajas?</legend>
        <div className="chips-fecha">
          <button type="button" className={chip === 'hoy' ? 'chip-fecha activo' : 'chip-fecha'} aria-pressed={chip === 'hoy'}
            onClick={() => { setElegirFecha(false); cambiar({ fecha: hoy }) }}>
            Hoy
          </button>
          <button type="button" className={chip === 'manana' ? 'chip-fecha activo' : 'chip-fecha'} aria-pressed={chip === 'manana'}
            onClick={() => { setElegirFecha(false); cambiar({ fecha: manana }) }}>
            Mañana
          </button>
          <button type="button" className={chip === 'elegir' ? 'chip-fecha activo' : 'chip-fecha'} aria-pressed={chip === 'elegir'}
            onClick={() => setElegirFecha(true)}>
            📅 Elegir
          </button>
        </div>
        {chip === 'elegir' && (
          <input
            type="date"
            aria-label="Fecha de viaje"
            min={hoy}
            max={maximo}
            value={busqueda.fecha}
            onChange={(e) => cambiar({ fecha: e.target.value })}
          />
        )}
      </fieldset>

      <label className="buscador-pasajeros">
        Pasajeros
        <select value={busqueda.pasajeros} onChange={(e) => cambiar({ pasajeros: Number(e.target.value) })}>
          {[1, 2, 3, 4].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>

      <button className="btn btn-buscar" type="submit">
        <span aria-hidden="true">🔍</span> Buscar
      </button>
      {error && (
        <p className="error-campo buscador-error" role="alert">
          <span aria-hidden="true">⚠️</span> {error}
        </p>
      )}
    </form>
  )
}
