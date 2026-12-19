import { ESTADISTICAS, FAQ, FLOTA } from './data'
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
