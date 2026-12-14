import { SERVICIOS, ESTADISTICAS, FAQ, FLOTA } from './data'
import { CiudadImg } from './Ciudades'
import { BusImg } from './Flota'

const NOTA = 'Maqueta visual: no envía datos, no procesa pagos y no se conecta a ningún servicio.'

export function Extras({ irA, simular }) {
  return (
    <>
      <section className="seccion">
        <h2>¡Te llevamos a diferentes destinos!</h2>
        <div className="grid grid-4">
          {['Ica', 'Arequipa', 'Cusco', 'Piura'].map((c) => (
            <article className="tarjeta" key={c}>
              <CiudadImg ciudad={c} />
              <h3>Viaja a {c}</h3>
              <p className="texto-suave">Saliendo de Lima</p>
              <button className="btn btn-primario btn-chico" onClick={() => simular(c, 'inicio')}>
                Simular viaje
              </button>
            </article>
          ))}
        </div>
        <button className="btn btn-borde" onClick={() => irA('rutas')}>
          Ver todos los destinos
        </button>
      </section>

      <section className="seccion">
        <h2>Nuestra flota</h2>
        <div className="grid grid-4">
          {FLOTA.slice(0, 4).map((f) => (
            <article className="tarjeta" key={f.nombre}>
              <BusImg nombre={f.nombre} />
              <h3>{f.nombre}</h3>
              <p className="texto-suave">{f.resumen}</p>
            </article>
          ))}
        </div>
        <button className="btn btn-borde" onClick={() => irA('servicios')}>
          Ver servicios y comparación
        </button>
      </section>

      <section className="seccion">
        <h2>¿Por qué escogernos?</h2>
        <div className="grid grid-3 estadisticas">
          {ESTADISTICAS.map(([grande, chico]) => (
            <div className="estadistica" key={grande}>
              <strong>{grande}</strong>
              <span>{chico}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="seccion">
        <h2>Preguntas frecuentes</h2>
        {FAQ.map(([pregunta, respuesta]) => (
          <details className="faq" key={pregunta}>
            <summary>{pregunta}</summary>
            <p>{respuesta}</p>
          </details>
        ))}
      </section>
    </>
  )
}

export function Contacto() {
  return (
    <section className="pagina">
      <h1>Contacto</h1>
      <div className="aviso">{NOTA}</div>
      <div className="grid grid-2">
        <form className="panel formulario" onSubmit={(e) => e.preventDefault()}>
          <fieldset disabled className="sin-borde">
            <label className="campo">
              Nombre
              <input placeholder="Tu nombre" />
            </label>
            <label className="campo">
              Correo electrónico
              <input placeholder="correo@ejemplo.com" />
            </label>
            <label className="campo">
              Mensaje
              <textarea rows="4" placeholder="Escribe tu mensaje" />
            </label>
          </fieldset>
          <div>
            <button className="btn btn-primario" type="button" disabled>
              Enviar (maqueta)
            </button>
          </div>
        </form>
        <div className="panel">
          <h3>Canales de referencia</h3>
          <p>WhatsApp 993 555 276</p>
          <p>Terminal Lima: Av. Javier Prado 1109, La Victoria.</p>
          <p className="texto-suave">Datos de referencia. Esta página no contacta con la empresa.</p>
        </div>
      </div>
    </section>
  )
}

export function Pago({ busqueda, servicio, tarifa, asientos, volver }) {
  const s = SERVICIOS.find((x) => x.nombre === servicio)
  const precio = tarifa ?? (s ? s.tarifa : null)
  return (
    <section className="pagina">
      <ol className="pasos" aria-label="Pasos de la simulación">
        <li className="paso activo" aria-current="step">6. Pago (maqueta)</li>
      </ol>
      <h1>Pago</h1>
      <div className="aviso aviso-rojo">
        <strong>Maqueta visual:</strong>
        <span>no se ingresan datos de tarjeta ni se procesa ningún pago.</span>
      </div>
      <div className="grid grid-2">
        <div className="panel">
          <h3>Resumen</h3>
          <p>
            {busqueda.origen} → {busqueda.destino} · {servicio}
          </p>
          <p>Asientos: {[...asientos].sort((a, b) => a - b).join(', ')}</p>
          <p>
            <strong>Total referencial: S/ {precio !== null ? precio * busqueda.pasajeros : '—'}</strong>
          </p>
        </div>
        <form className="panel formulario" onSubmit={(e) => e.preventDefault()}>
          <h3>Método de pago</h3>
          <fieldset disabled className="sin-borde">
            <label className="check"><input type="radio" name="m" /> Tarjeta de crédito o débito</label>
            <label className="check"><input type="radio" name="m" /> Billetera digital</label>
            <label className="check"><input type="radio" name="m" /> Transferencia</label>
            <label className="campo">
              Número de tarjeta
              <input placeholder="0000 0000 0000 0000" />
            </label>
          </fieldset>
          <div>
            <button className="btn btn-primario" type="button" disabled>
              Pagar (deshabilitado)
            </button>
          </div>
        </form>
      </div>
      <button className="btn btn-borde" onClick={volver}>
        ← Volver al resumen
      </button>
    </section>
  )
}
