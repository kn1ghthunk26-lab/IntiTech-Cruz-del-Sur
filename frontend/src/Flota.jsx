import { useState } from 'react'
import { FLOTA } from './data'

const SIN_DATOS = 'Descripción pendiente de validación.'

export function resumenDe(nombre) {
  const f = FLOTA.find((x) => x.nombre === nombre)
  return f ? f.resumen : SIN_DATOS
}

// Foto del bus; si el servicio no tiene foto se muestra un recuadro de muestra.
export function BusImg({ nombre }) {
  const f = FLOTA.find((x) => x.nombre === nombre)
  if (!f) return <div className="imagen">Imagen de muestra</div>
  return (
    <div className={`bus-foto ${f.fondo}`}>
      <img src={f.img} alt={`Bus ${f.nombre}`} loading="lazy" />
      {f.ilustrativa && <span className="bus-etiqueta">Imagen ilustrativa</span>}
    </div>
  )
}

// Iconos propios (trazo amarillo sobre círculo azul oscuro).
const TRAZOS = {
  luz: (
    <>
      <circle cx="24" cy="24" r="6" />
      <path d="M24 10v4M24 34v4M10 24h4M34 24h4M14 14l3 3M31 31l3 3M34 14l-3 3M17 31l-3 3" />
    </>
  ),
  asiento: (
    <>
      <path d="M13 26l8-6 6 3-4 8h-8z" />
      <path d="M20 14q8-3 14 6" />
      <path d="M32 17l2 4-4 0" />
    </>
  ),
  cinturon: (
    <>
      <rect x="12" y="25" width="12" height="7" rx="2" transform="rotate(-40 18 28)" />
      <path d="M26 22l8-8" />
    </>
  ),
  pantalla: (
    <>
      <rect x="10" y="13" width="28" height="18" rx="2" />
      <path d="M24 36v-4M19 36h10" />
    </>
  ),
  clima: (
    <>
      <rect x="21" y="10" width="6" height="18" rx="3" />
      <circle cx="24" cy="32" r="4" />
      <path d="M12 18h4M12 24h4M32 18h4M32 24h4" />
    </>
  ),
  piso2: (
    <>
      <rect x="9" y="11" width="30" height="24" rx="4" />
      <path d="M9 23h30M15 11v12M24 11v12M33 11v12" />
      <circle cx="16" cy="37" r="2.5" />
      <circle cx="32" cy="37" r="2.5" />
    </>
  ),
  piso1: (
    <>
      <rect x="9" y="16" width="30" height="16" rx="4" />
      <path d="M9 24h30M18 16v8M28 16v8" />
      <circle cx="16" cy="35" r="2.5" />
      <circle cx="32" cy="35" r="2.5" />
    </>
  ),
  wc: (
    <>
      <circle cx="16" cy="13" r="3" />
      <path d="M16 18v10M12 20l4-2 4 2M16 28l-3 8M16 28l3 8" />
      <circle cx="32" cy="13" r="3" />
      <path d="M32 18v10M28 20l4-2 4 2M32 28l-3 8M32 28l3 8M24 12v26" />
    </>
  ),
  gps: (
    <>
      <path d="M24 38s-9-9-9-16a9 9 0 0118 0c0 7-9 16-9 16z" />
      <circle cx="24" cy="22" r="3.5" />
    </>
  ),
  wifi: (
    <>
      <path d="M10 20q14-12 28 0M15 26q9-8 18 0M20 32q4-4 8 0" />
      <circle cx="24" cy="37" r="1.5" />
    </>
  ),
  tripulante: (
    <>
      <path d="M13 26v-3a11 11 0 0122 0v3" />
      <rect x="10" y="24" width="5" height="9" rx="2" />
      <rect x="33" y="24" width="5" height="9" rx="2" />
      <path d="M35 33q0 5-8 5" />
    </>
  ),
  luces: (
    <>
      <path d="M26 14l9-3 2 9-9 3z" />
      <path d="M26 14l-6 8 9 1M12 28q3-3 6 0t6 0M12 34q3-3 6 0t6 0" />
    </>
  ),
}

function Icono({ tipo }) {
  return (
    <svg viewBox="0 0 48 48" className="icono-flota" aria-hidden="true">
      <circle cx="24" cy="24" r="23" className="icono-fondo" />
      <g className="icono-trazo">{TRAZOS[tipo] || TRAZOS.luz}</g>
    </svg>
  )
}

// Selector de servicio + foto + prestaciones
export function FlotaDetalle({ inicial = 0 }) {
  const [i, setI] = useState(inicial)
  const f = FLOTA[i]
  return (
    <section className="seccion" aria-labelledby="titulo-prestaciones">
      <h2 id="titulo-prestaciones">Prestaciones por servicio</h2>
      <div className="pestanas" role="tablist" aria-label="Servicios">
        {FLOTA.map((x, n) => (
          <button
            type="button"
            role="tab"
            key={x.nombre}
            aria-selected={n === i}
            className={n === i ? 'pestana activa' : 'pestana'}
            onClick={() => setI(n)}
          >
            {x.nombre}
          </button>
        ))}
      </div>

      <div className="panel flota-detalle" role="tabpanel">
        <div className="flota-foto">
          <BusImg nombre={f.nombre} />
          <h3>{f.nombre}</h3>
          <p className="texto-suave">{f.resumen}</p>
        </div>
        {f.items.length > 0 ? (
          <ul className="flota-items">
            {f.items.map(([icono, texto]) => (
              <li key={texto}>
                <Icono tipo={icono} />
                <span>{texto}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="texto-suave">Las prestaciones de este servicio están pendientes de validación.</p>
        )}
      </div>
      {f.notas.map((n) => (
        <p className="texto-suave" key={n}>
          {n}
        </p>
      ))}
      <p className="texto-suave">
        Prestaciones tomadas de las capturas de referencia; deben validarse con la empresa antes
        de presentarse como información oficial.
      </p>
    </section>
  )
}
