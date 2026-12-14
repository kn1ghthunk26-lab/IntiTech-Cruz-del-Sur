import { useEffect, useState } from 'react'
import { BANNERS } from './data'

// Tiempo entre banners (ms). La animación de desplazamiento dura 0.5 s (ver tema.css).
const INTERVALO_MS = 5000

export function Carrusel() {
  const [actual, setActual] = useState(0)
  const [pausa, setPausa] = useState(false)
  const total = BANNERS.length

  const ir = (n) => setActual((n + total) % total)

  useEffect(() => {
    const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (pausa || reducir) return undefined
    const id = setInterval(() => setActual((a) => (a + 1) % total), INTERVALO_MS)
    return () => clearInterval(id)
  }, [pausa, total])

  return (
    <section
      className="carrusel"
      aria-roledescription="carrusel"
      aria-label="Promociones y novedades"
      onMouseEnter={() => setPausa(true)}
      onMouseLeave={() => setPausa(false)}
      onFocus={() => setPausa(true)}
      onBlur={() => setPausa(false)}
    >
      <div className="carrusel-pista" style={{ transform: `translateX(-${actual * 100}%)` }}>
        {BANNERS.map((b, i) => (
          <div
            className="carrusel-slide"
            key={b.src}
            role="group"
            aria-roledescription="diapositiva"
            aria-label={`${i + 1} de ${total}`}
            aria-hidden={i !== actual}
          >
            <img src={b.src} alt={b.alt} loading={i === 0 ? 'eager' : 'lazy'} />
          </div>
        ))}
      </div>

      <button type="button" className="carrusel-flecha izq" onClick={() => ir(actual - 1)} aria-label="Banner anterior">
        ‹
      </button>
      <button type="button" className="carrusel-flecha der" onClick={() => ir(actual + 1)} aria-label="Banner siguiente">
        ›
      </button>

      <div className="carrusel-puntos">
        {BANNERS.map((b, i) => (
          <button
            type="button"
            key={b.src}
            className={i === actual ? 'punto activo' : 'punto'}
            onClick={() => ir(i)}
            aria-label={`Ir al banner ${i + 1}`}
            aria-current={i === actual}
          />
        ))}
      </div>
    </section>
  )
}
