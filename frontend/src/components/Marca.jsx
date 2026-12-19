// Franja de medios de pago (solo informativa; los pagos de la demo son simulados)
const MEDIOS = [
  { nombre: 'Visa', clase: 'mp-visa' },
  { nombre: 'Mastercard', clase: 'mp-master' },
  { nombre: 'American Express', clase: 'mp-amex' },
  { nombre: 'Diners Club', clase: 'mp-diners' },
  { nombre: 'Yape', clase: 'mp-yape' },
  { nombre: 'Plin', clase: 'mp-plin' },
  { nombre: 'Transferencia', clase: 'mp-transf' },
  { nombre: 'Pago en efectivo', clase: 'mp-efectivo' },
]

export function MediosPago() {
  return (
    <section className="medios-pago" aria-labelledby="medios-pago-titulo">
      <h2 id="medios-pago-titulo">
        Contamos con <span>diferentes opciones</span> de pago
      </h2>
      <ul>
        {MEDIOS.map((m) => (
          <li key={m.nombre} className={`medio ${m.clase}`}>
            {m.nombre}
          </li>
        ))}
      </ul>
      <p className="texto-suave">Medios de pago simulados: la demostración no cobra dinero real.</p>
    </section>
  )
}

// Marca del equipo desarrollador, al final de la página.
export function MarcaDesarrollador() {
  return (
    <div className="marca-dev">
      <span>Powered by</span>
      <span className="marca-dev-logo" aria-label="IntiTech">
        <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
          <circle cx="16" cy="16" r="6.5" fill="#f0b429" />
          <g stroke="#f0b429" strokeWidth="2.4" strokeLinecap="round">
            <path d="M16 2.5v4M16 25.5v4M2.5 16h4M25.5 16h4M6.4 6.4l2.8 2.8M22.8 22.8l2.8 2.8M25.6 6.4l-2.8 2.8M9.2 22.8l-2.8 2.8" />
          </g>
        </svg>
        <strong>
          Inti<span>Tech</span>
        </strong>
      </span>
    </div>
  )
}
