import { useEffect, useState } from 'react'
import './App.css'
import './tema.css'
import { Extras, Contacto, Pago } from './Extras'
import { CiudadImg } from './Ciudades'
import { Carrusel } from './Carrusel'
import { BusImg, FlotaDetalle, resumenDe } from './Flota'
import { useCiudades, buscarViajes, obtenerAsientos, crearReserva, hoyLocal, fechaEn, horaDe, fechaDe } from './api'
import {
  SERVICIOS,
  SERVICIOS_INICIO,
  REGIONES,
  DESTINOS,
  DESTACADOS,
  TOTAL_ASIENTOS,
  OCUPADOS,
  NOTICIAS_INICIALES,
  PASOS,
} from './data'

const MENU = [
  { id: 'inicio', texto: 'Inicio' },
  { id: 'nosotros', texto: 'Quiénes somos' },
  { id: 'servicios', texto: 'Servicios' },
  { id: 'rutas', texto: 'Rutas y destinos' },
  { id: 'agencias', texto: 'Agencias' },
  { id: 'noticias', texto: 'Noticias' },
  { id: 'pasajero', texto: 'Pasajero frecuente' },
  { id: 'atencion', texto: 'Atención al cliente' },
]

// Vistas que forman parte del flujo de simulación (pasos 2 a 5)
const PASO_DE_VISTA = { resultados: 2, servicio: 3, asientos: 4, datos: 5, resumen: 5, pago: 6 }

/* =====================================================
   Piezas reutilizables
   ===================================================== */
function AvisoSimulacion() {
  return (
    <div className="aviso aviso-rojo">
      <strong>Simulación académica:</strong>
      <span>esta acción no genera una reserva real ni procesa pagos.</span>
    </div>
  )
}

function AvisoDatos() {
  return (
    <div className="aviso aviso-bloque">
      <strong>Datos referenciales para demostración académica.</strong>
      <span>
        Tarifas y disponibilidad reales dependen de la fecha y de la oferta vigente. Consultar
        disponibilidad actual con la empresa.
      </span>
    </div>
  )
}

function Aviso({ children }) {
  return <div className="aviso">{children}</div>
}

function Chip({ children, verde }) {
  return <span className={verde ? 'chip chip-verde' : 'chip'}>{children}</span>
}

function ErrorCampo({ texto }) {
  if (!texto) return null
  return (
    <p className="error-campo" role="alert">
      <span aria-hidden="true">⚠️</span> {texto}
    </p>
  )
}

function Pasos({ actual }) {
  return (
    <ol className="pasos" aria-label="Pasos de la simulación">
      {PASOS.map((texto, i) => (
        <li
          key={texto}
          className={i + 1 === actual ? 'paso activo' : 'paso'}
          aria-current={i + 1 === actual ? 'step' : undefined}
        >
          {texto}
        </li>
      ))}
    </ol>
  )
}

function Cabecera({ activa, irA }) {
  return (
    <header className="cabecera">
      <div className="barra-sup">
        <span>WhatsApp 993 555 276 · Av. Javier Prado 1109, La Victoria</span>
        <span className="barra-enlaces">
          <button onClick={() => irA('contacto')}>Contacto</button>
          <button onClick={() => irA('pasajero')}>Pasajero frecuente</button>
          <button onClick={() => irA('atencion')}>Atención al cliente</button>
        </span>
      </div>
      <div className="cabecera-interior">
        <button className="marca" onClick={() => irA('inicio')}>
          <strong>Cruz del Sur — prototipo académico</strong>
          <span>Espacio reservado para el logotipo oficial</span>
        </button>
        <nav className="menu" aria-label="Principal">
          {MENU.map((item) => (
            <button
              key={item.id}
              className={activa === item.id ? 'menu-enlace activo' : 'menu-enlace'}
              onClick={() => irA(item.id)}
            >
              {item.texto}
            </button>
          ))}
        </nav>
      </div>
      <div className="franja" />
    </header>
  )
}

function Pie({ irA }) {
  return (
    <footer className="pie">
      <div className="franja" />
      <div className="pie-interior">
        <p>
          <strong>Prototipo académico.</strong> No es un canal oficial de venta. No procesa
          reservas ni pagos.
        </p>
        <p>
          Canales de referencia: WhatsApp 993 555 276 · Terminal Lima: Av. Javier Prado 1109, La
          Victoria.
        </p>
        <div className="pie-botones">
          <button onClick={() => irA('atencion')}>Atención al cliente</button>
          <button onClick={() => irA('pasajero')}>Pasajero frecuente</button>
          <button onClick={() => irA('contacto')}>Contacto</button>
        </div>
        <div className="pie-botones">
          <button onClick={() => irA('admin')}>Acceso administración (demo)</button>
        </div>
      </div>
    </footer>
  )
}

/* =====================================================
   1. Inicio y buscador
   ===================================================== */
function Buscador({ busqueda, setBusqueda, onBuscar }) {
  const [error, setError] = useState('')
  const { ciudades, enLinea } = useCiudades()

  function cambiar(campo, valor) {
    setBusqueda({ ...busqueda, [campo]: valor })
  }

  function enviar(event) {
    event.preventDefault()
    if (!busqueda.destino) return setError('Elige una ciudad de destino.')
    if (busqueda.destino === busqueda.origen)
      return setError('El origen y el destino deben ser distintos.')
    setError('')
    onBuscar()
  }

  return (
    <form className="buscador" onSubmit={enviar} noValidate>
      <div className="buscador-campos">
        <label>
          Origen
          <select value={busqueda.origen} onChange={(e) => cambiar('origen', e.target.value)}>
            {ciudades.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          Destino
          <select value={busqueda.destino} onChange={(e) => cambiar('destino', e.target.value)}>
            <option value="">Elige destino</option>
            {ciudades.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          Fecha de viaje
          <input
            type="date"
            min={hoyLocal()}
            max={enLinea ? fechaEn(13) : undefined}
            value={busqueda.fecha}
            onChange={(e) => cambiar('fecha', e.target.value)}
          />
        </label>
        <label>
          Tipo de viaje
          <select value={busqueda.tipo} onChange={(e) => cambiar('tipo', e.target.value)}>
            <option>Solo ida</option>
            <option>Ida y vuelta (demo)</option>
          </select>
        </label>
        <label>
          Pasajeros
          <select
            value={busqueda.pasajeros}
            onChange={(e) => cambiar('pasajeros', Number(e.target.value))}
          >
            {[1, 2, 3, 4].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
      </div>
      <button className="btn btn-primario" type="submit">
        Buscar viajes
      </button>
      <ErrorCampo texto={error} />
    </form>
  )
}

function Inicio({ busqueda, setBusqueda, onBuscar, simular, irA }) {
  return (
    <>
      <Carrusel />

      <section className="hero">
        <h1>Viaja por el Perú con información clara</h1>
        <p className="hero-texto">
          Prueba el buscador y recorre una simulación de reserva paso a paso.
        </p>
        <Buscador busqueda={busqueda} setBusqueda={setBusqueda} onBuscar={onBuscar} />
      </section>

      <AvisoSimulacion />

      <section className="seccion">
        <h2>Destinos destacados</h2>
        <div className="grid grid-3">
          {DESTACADOS.map((ciudad) => (
            <article className="tarjeta" key={ciudad}>
              <CiudadImg ciudad={ciudad} />
              <h3>Lima – {ciudad}</h3>
              <p className="texto-suave">Ruta listada como principal en el sitio oficial.</p>
              <button className="btn btn-borde" onClick={() => simular(ciudad, 'inicio')}>
                Ver viajes de muestra
              </button>
            </article>
          ))}
        </div>
      </section>

      <Extras irA={irA} simular={simular} />

      <section className="seccion">
        <h2>Servicios</h2>
        <p>
          Denominaciones tomadas de la página oficial de servicios:{' '}
          {SERVICIOS_INICIO.map((s) => (
            <Chip key={s} verde>
              {s}
            </Chip>
          ))}
        </p>
        <button className="btn btn-borde" onClick={() => irA('servicios')}>
          Ver servicios
        </button>
      </section>

      <section className="seccion">
        <h2>Atención al cliente</h2>
        <p>
          Escríbenos por el formulario de prueba o consulta los canales oficiales en el pie de
          página.
        </p>
        <button className="btn btn-borde" onClick={() => irA('atencion')}>
          Ir a atención
        </button>
      </section>

      <section className="seccion">
        <h2>Pasajero frecuente</h2>
        <div className="panel">
          <p>Crea una cuenta de demostración y recibe avisos simulados de viajes disponibles.</p>
          <button className="btn btn-primario" onClick={() => irA('pasajero')}>
            Crear cuenta o entrar
          </button>
        </div>
      </section>
    </>
  )
}

/* =====================================================
   2. Quiénes somos
   ===================================================== */
function QuienesSomos() {
  const bloques = [
    {
      t: 'Reseña histórica',
      p: 'Transportes Cruz del Sur fue fundada el 2 de julio de 1960 en Arequipa. Desde entonces amplió su red de rutas hacia la costa, la sierra y la selva del Perú. Texto de demostración: reemplazar con la reseña oficial del cliente.',
    },
    {
      t: 'Grupo Ibárcena',
      p: 'Cruz del Sur forma parte del Grupo Ibárcena, junto con las empresas TAIR, LUXURY y PIANGESA. Descripción de cada empresa pendiente de validación del cliente.',
    },
    {
      t: 'Misión',
      p: 'Brindar un servicio de transporte terrestre de pasajeros seguro, puntual y cómodo, con una atención de calidad en cada viaje. Texto de demostración pendiente de validación.',
    },
    {
      t: 'Visión',
      p: 'Ser la empresa de transporte terrestre preferida del Perú y la región, reconocida por su seguridad, innovación y servicio. Texto de demostración pendiente de validación.',
    },
    {
      t: 'Servicios',
      p: 'Categorías de servicio: Confort Suite, Cruzero Suite, Cruzero Evolution, Cruzero Plus, Ica Line Express e Internacional (Chile, Argentina, Colombia y Ecuador).',
    },
    {
      t: 'Valores',
      p: 'Seguridad, puntualidad, respeto al pasajero y compromiso con la calidad. Texto de demostración pendiente de validación.',
    },
  ]
  return (
    <section className="pagina">
      <h1>Quiénes somos</h1>
      <Aviso>Contenido de demostración pendiente de validación por el cliente.</Aviso>
      <div className="grid grid-2">
        {bloques.map((b) => (
          <article className="tarjeta" key={b.t}>
            <h3>{b.t}</h3>
            <p className="texto-suave">{b.p}</p>
          </article>
        ))}
      </div>
    </section>
  )
}

/* =====================================================
   3. Servicios
   ===================================================== */
function Servicios({ verServicio }) {
  const orden = ['Cruzero Suite', 'Cruzero Evolution', 'Cruzero Plus', 'Confort Suite', 'Ica Line Express', 'Confort']
  return (
    <section className="pagina">
      <h1>Servicios</h1>
      <p className="texto-suave">
        Nombres confirmados. Descripciones y prestaciones están pendientes de validación del
        cliente.
      </p>
      <div className="grid grid-4">
        {orden.map((nombre) => (
          <article className="tarjeta" key={nombre}>
            <BusImg nombre={nombre} />
            <h3>{nombre}</h3>
            <p>
              <Chip verde>Nombre verificado</Chip>
            </p>
            <p className="texto-suave">{resumenDe(nombre)}</p>
            <button className="btn btn-borde" onClick={() => verServicio(nombre, 'servicios')}>
              Ver comparación
            </button>
          </article>
        ))}
        <article className="tarjeta">
          <div className="imagen">Imagen de muestra</div>
          <h3>Internacional</h3>
          <p>
            <Chip verde>Nombre verificado</Chip>
          </p>
          <p className="texto-suave">
            Rutas a Chile, Argentina, Colombia y Ecuador. Destinos, horarios y tarifas pendientes
            de validación del cliente.
          </p>
        </article>
      </div>

      <FlotaDetalle />
    </section>
  )
}

/* =====================================================
   4. Rutas y destinos
   ===================================================== */
function Rutas({ simular, usarComoOrigen }) {
  const [texto, setTexto] = useState('')
  const [region, setRegion] = useState('Todas')
  const filtro = texto.trim().toLowerCase()

  const regiones = REGIONES.filter((r) => region === 'Todas' || r.nombre === region)
    .map((r) => ({
      ...r,
      ciudades: r.ciudades.filter((c) => c.nombre.toLowerCase().includes(filtro)),
    }))
    .filter((r) => r.ciudades.length > 0)

  const hayResultados = regiones.length > 0

  return (
    <section className="pagina">
      <h1>Rutas y destinos</h1>
      <p className="texto-suave">Destinos nacionales por región de viaje, según la lista del cliente.</p>
      <AvisoDatos />

      <div className="filtros">
        <label>
          Buscar destino
          <input value={texto} onChange={(e) => setTexto(e.target.value)} />
        </label>
        <label>
          Región de viaje
          <select value={region} onChange={(e) => setRegion(e.target.value)}>
            <option>Todas</option>
            {REGIONES.map((r) => (
              <option key={r.nombre}>{r.nombre}</option>
            ))}
          </select>
        </label>
      </div>

      {!hayResultados && (
        <div className="panel">
          <p>No hay destinos que coincidan con la búsqueda. Prueba con otro nombre o región.</p>
        </div>
      )}

      {regiones.map((r) => (
        <div key={r.nombre}>
          <h2 className="subtitulo">{r.nombre}</h2>
          <div className="grid grid-4">
            {r.nombre === 'Centro y Selva Central' && !filtro && (
              <article className="tarjeta">
                <h3>Lima</h3>
                <p className="texto-suave">Terminales: Javier Prado y Plaza Norte.</p>
                <button className="btn btn-borde" onClick={usarComoOrigen}>
                  Usar como origen
                </button>
              </article>
            )}
            {r.ciudades.map((c) => (
              <article className="tarjeta" key={c.nombre}>
                <h3>Lima → {c.nombre}</h3>
                <p className="texto-suave">Horarios y tarifas: datos de demostración al simular.</p>
                <button className="btn btn-primario btn-chico" onClick={() => simular(c.nombre, 'rutas')}>
                  Simular viaje
                </button>
              </article>
            ))}
          </div>
        </div>
      ))}
    </section>
  )
}

/* =====================================================
   5. Agencias
   ===================================================== */
function Agencias() {
  return (
    <section className="pagina">
      <h1>Agencias y terminales</h1>
      <Aviso>
        Direcciones y teléfonos de agencias: datos de demostración (ficticios), pendientes de
        validación del cliente. Solo se confirma la dirección del terminal central de Lima.
      </Aviso>

      <article className="tarjeta tarjeta-ancha">
        <h3>Lima</h3>
        <p>
          Terminal central: Av. Javier Prado 1109, La Victoria. Teléfono de referencia: WhatsApp
          993 555 276. Terminal Plaza Norte: dirección y teléfono pendientes de validación.
        </p>
      </article>

      {REGIONES.map((r) => (
        <div key={r.nombre}>
          <h2 className="subtitulo">{r.nombre}</h2>
          <div className="grid grid-4">
            {r.ciudades.map((c) => (
              <article className="tarjeta tarjeta-agencia" key={c.nombre}>
                <h3>Agencia {c.nombre}</h3>
                <p>Dirección: pendiente de validación (dato de demostración)</p>
                <p>Teléfono: {c.tel} 000-000 (ficticio)</p>
              </article>
            ))}
          </div>
        </div>
      ))}
    </section>
  )
}

/* =====================================================
   6. Noticias
   ===================================================== */
function Noticias({ noticias }) {
  return (
    <section className="pagina pagina-alta">
      <h1>Noticias y publicaciones</h1>
      <Aviso>Artículos inventados para la demostración. Se gestionan desde el panel.</Aviso>
      {noticias.length === 0 && (
        <div className="panel">
          <p>No hay publicaciones por ahora.</p>
        </div>
      )}
      {noticias.map((n) => (
        <article className="tarjeta tarjeta-ancha" key={n.id}>
          <div className="imagen imagen-ancha">Imagen de muestra</div>
          <h3>{n.titulo}</h3>
          <Chip>Dato de demostración</Chip>
        </article>
      ))}
    </section>
  )
}

/* =====================================================
   7. Pasajero frecuente
   ===================================================== */
function Pasajero({ sesion, setSesion, simular }) {
  const [datos, setDatos] = useState({ nombre: '', correo: '', clave: '' })
  const [destinos, setDestinos] = useState([])
  const [errores, setErrores] = useState({})

  function alternarDestino(ciudad) {
    setDestinos(destinos.includes(ciudad) ? destinos.filter((d) => d !== ciudad) : [...destinos, ciudad])
  }

  function crearSesion(nombre, ciudades) {
    setSesion({
      nombre,
      destinos: ciudades,
      prefs: { viajes: true, recordatorios: true, cambios: false },
      canal: 'Correo',
      notifs: [{ id: 1, texto: 'Bienvenido/a a tu cuenta de demostración.', leida: false }],
    })
  }

  function crearCuenta(event) {
    event.preventDefault()
    const e = {}
    if (!datos.nombre.trim()) e.nombre = 'Escribe un nombre (puede ser ficticio).'
    if (!datos.correo.includes('@')) e.correo = 'Escribe un correo ficticio con @.'
    setErrores(e)
    if (Object.keys(e).length === 0) crearSesion(datos.nombre.trim(), destinos)
  }

  function entrarMuestra() {
    crearSesion('Persona de muestra', ['Arequipa', 'Cusco'])
  }

  /* ----- Con sesión iniciada ----- */
  if (sesion) {
    const sinLeer = sesion.notifs.filter((n) => !n.leida).length

    function actualizar(cambios) {
      setSesion({ ...sesion, ...cambios })
    }

    function nuevaNotificacion() {
      const ciudad = sesion.destinos.length
        ? sesion.destinos[Math.floor(Math.random() * sesion.destinos.length)]
        : null
      const texto = ciudad
        ? `Hay viajes de muestra disponibles hacia ${ciudad}.`
        : 'Recordatorio de viaje (simulado).'
      actualizar({
        notifs: [{ id: Date.now(), texto, leida: false }, ...sesion.notifs],
      })
    }

    function marcarLeida(id) {
      actualizar({ notifs: sesion.notifs.map((n) => (n.id === id ? { ...n, leida: true } : n)) })
    }

    return (
      <section className="pagina">
        <h1>Hola, {sesion.nombre}</h1>
        <Aviso>Cuenta de demostración: no se envían correos ni mensajes reales.</Aviso>

        <h2 className="subtitulo">
          Viajes disponibles de tu interés <Chip>Dato de demostración</Chip>
        </h2>
        {sesion.destinos.length === 0 ? (
          <div className="panel">
            <p>No elegiste destinos de interés al crear la cuenta.</p>
          </div>
        ) : (
          <div className="grid grid-2">
            {sesion.destinos.map((c) => (
              <article className="tarjeta" key={c}>
                <h3>Lima → {c}</h3>
                <p className="texto-suave">Fechas y tarifas: se muestran al simular.</p>
                <button className="btn btn-primario btn-chico" onClick={() => simular(c, 'pasajero')}>
                  Simular viaje
                </button>
              </article>
            ))}
          </div>
        )}

        <h2 className="subtitulo">Preferencias de notificación</h2>
        <div className="panel">
          <div className="fila-checks">
            <label className="check">
              <input
                type="checkbox"
                checked={sesion.prefs.viajes}
                onChange={(e) => actualizar({ prefs: { ...sesion.prefs, viajes: e.target.checked } })}
              />
              Viajes disponibles hacia mis destinos
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={sesion.prefs.recordatorios}
                onChange={(e) =>
                  actualizar({ prefs: { ...sesion.prefs, recordatorios: e.target.checked } })
                }
              />
              Recordatorios de viaje
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={sesion.prefs.cambios}
                onChange={(e) => actualizar({ prefs: { ...sesion.prefs, cambios: e.target.checked } })}
              />
              Cambios en servicios
            </label>
          </div>
          <label className="campo campo-corto">
            Canal (simulado)
            <select value={sesion.canal} onChange={(e) => actualizar({ canal: e.target.value })}>
              <option>Correo</option>
              <option>WhatsApp</option>
            </select>
          </label>
        </div>

        <h2 className="subtitulo">Notificaciones ({sinLeer} sin leer)</h2>
        <div className="botones-fila">
          <button className="btn btn-borde" onClick={nuevaNotificacion}>
            Simular nueva notificación
          </button>
          <button className="btn btn-borde" onClick={() => setSesion(null)}>
            Cerrar sesión (demo)
          </button>
        </div>
        <ul className="notificaciones">
          {sesion.notifs.map((n) => (
            <li key={n.id} className="panel notificacion">
              <span>
                <strong>{n.leida ? 'Leída' : '● Nuevo'}</strong> · {n.texto}
              </span>
              {!n.leida && (
                <button className="btn btn-borde btn-chico" onClick={() => marcarLeida(n.id)}>
                  Marcar leída
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>
    )
  }

  /* ----- Sin sesión: crear cuenta ----- */
  return (
    <section className="pagina">
      <h1>Pasajero frecuente</h1>
      <Aviso>
        Cuenta de demostración: no se guarda nada ni se envían notificaciones reales. Usa datos
        ficticios.
      </Aviso>
      <form className="panel formulario formulario-ancho" onSubmit={crearCuenta} noValidate>
        <label className="campo">
          Nombre (ficticio)
          <input
            className={errores.nombre ? 'invalido' : ''}
            value={datos.nombre}
            onChange={(e) => setDatos({ ...datos, nombre: e.target.value })}
          />
          <ErrorCampo texto={errores.nombre} />
        </label>
        <label className="campo">
          Correo (ficticio)
          <input
            className={errores.correo ? 'invalido' : ''}
            value={datos.correo}
            onChange={(e) => setDatos({ ...datos, correo: e.target.value })}
          />
          <ErrorCampo texto={errores.correo} />
        </label>
        <label className="campo">
          Contraseña de muestra
          <input
            type="password"
            value={datos.clave}
            onChange={(e) => setDatos({ ...datos, clave: e.target.value })}
          />
        </label>

        <fieldset className="intereses">
          <legend>Destinos de interés</legend>
          <div className="intereses-lista">
            {DESTINOS.map((c) => (
              <label className="check" key={c}>
                <input type="checkbox" checked={destinos.includes(c)} onChange={() => alternarDestino(c)} />
                {c}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="botones-fila">
          <button className="btn btn-primario" type="submit">
            Crear cuenta (simulada)
          </button>
          <button className="btn btn-borde" type="button" onClick={entrarMuestra}>
            Entrar con cuenta de muestra
          </button>
        </div>
      </form>
    </section>
  )
}

/* =====================================================
   8. Atención al cliente
   ===================================================== */
function Atencion({ registrarConsulta }) {
  const vacio = { tipo: 'Consulta', nombre: '', mensaje: '' }
  const [datos, setDatos] = useState(vacio)
  const [errores, setErrores] = useState({})
  const [enviado, setEnviado] = useState(false)

  function enviar(event) {
    event.preventDefault()
    const e = {}
    if (!datos.nombre.trim()) e.nombre = 'Escribe un nombre (puede ser ficticio).'
    if (datos.mensaje.trim().length < 10) e.mensaje = 'El mensaje debe tener al menos 10 caracteres.'
    setErrores(e)
    if (Object.keys(e).length > 0) return setEnviado(false)
    registrarConsulta({ ...datos, nombre: datos.nombre.trim(), mensaje: datos.mensaje.trim() })
    setDatos(vacio)
    setEnviado(true)
  }

  return (
    <section className="pagina">
      <h1>Atención al cliente</h1>
      <Aviso>
        Formulario de demostración: el registro es simulado y aparece en la bandeja del panel. No
        escribas datos reales.
      </Aviso>
      <form className="panel formulario" onSubmit={enviar} noValidate>
        <label className="campo">
          Tipo
          <select value={datos.tipo} onChange={(e) => setDatos({ ...datos, tipo: e.target.value })}>
            <option>Consulta</option>
            <option>Queja</option>
            <option>Reclamo</option>
          </select>
        </label>
        <label className="campo">
          Nombre (ficticio)
          <input
            className={errores.nombre ? 'invalido' : ''}
            value={datos.nombre}
            onChange={(e) => setDatos({ ...datos, nombre: e.target.value })}
          />
          <ErrorCampo texto={errores.nombre} />
        </label>
        <label className="campo">
          Mensaje
          <textarea
            rows="4"
            className={errores.mensaje ? 'invalido' : ''}
            value={datos.mensaje}
            onChange={(e) => setDatos({ ...datos, mensaje: e.target.value })}
          />
          <ErrorCampo texto={errores.mensaje} />
        </label>
        <div>
          <button className="btn btn-primario" type="submit">
            Enviar (simulado)
          </button>
        </div>
        {enviado && (
          <p className="ok-campo" role="status">
            Registro simulado guardado en la bandeja del panel. No se envió a ningún canal real.
          </p>
        )}
      </form>
      <p className="texto-suave">
        Las consultas, quejas y reclamos enviados se registran en la bandeja del panel
        administrativo (registro simulado en esta etapa).
      </p>
    </section>
  )
}

/* =====================================================
   Flujo de simulación (pasos 2 a 5)
   ===================================================== */
function Resultados({ busqueda, verServicio }) {
  const fecha = busqueda.fecha || hoyLocal()
  const [estado, setEstado] = useState({ cargando: true, viajes: [], fallo: null })

  useEffect(() => {
    let activo = true
    buscarViajes(busqueda.origen, busqueda.destino, fecha)
      .then((viajes) => activo && setEstado({ cargando: false, viajes, fallo: null }))
      .catch((e) =>
        activo &&
        setEstado({ cargando: false, viajes: [], fallo: e.status === 400 ? e.message : 'conexion' })
      )
    return () => {
      activo = false
    }
  }, [busqueda.origen, busqueda.destino, fecha])

  const { cargando, viajes, fallo } = estado

  return (
    <section className="pagina">
      <Pasos actual={2} />
      <h1>
        {busqueda.origen} → {busqueda.destino} · {fecha} · {busqueda.pasajeros} pasajero(s)
      </h1>
      {!busqueda.fecha && <Aviso>No elegiste fecha: se muestran los viajes de hoy.</Aviso>}

      {cargando && <p>Buscando viajes…</p>}

      {!cargando && fallo === 'conexion' && (
        <>
          <Aviso>
            No se pudo conectar con el servidor. Se muestran datos de demostración del sitio, sin
            salidas reales de la base de datos.
          </Aviso>
          <div className="grid grid-4">
            {SERVICIOS.map((s) => (
              <article className="tarjeta" key={s.nombre}>
                <BusImg nombre={s.nombre} />
                <h3>{s.nombre}</h3>
                <p>Salida: {s.salida}</p>
                <p>Tarifa referencial: S/ {s.tarifa}</p>
                <p>
                  <Chip>Dato de demostración</Chip>
                </p>
                <button className="btn btn-primario btn-chico" onClick={() => verServicio(s.nombre, null)}>
                  Ver detalle
                </button>
              </article>
            ))}
          </div>
        </>
      )}

      {!cargando && fallo && fallo !== 'conexion' && <Aviso>{fallo}</Aviso>}

      {!cargando && !fallo && viajes.length === 0 && (
        <Aviso>
          No hay salidas programadas para esa fecha. La base de demostración tiene viajes entre
          todas las ciudades durante 14 días a partir de la fecha en que se cargaron los datos.
          Prueba con otra fecha.
        </Aviso>
      )}

      {!cargando && !fallo && viajes.length > 0 && (
        <>
          <AvisoDatos />
          <div className="grid grid-4">
            {viajes.map((v) => {
              const sinCupo = v.asientos_libres < busqueda.pasajeros
              const otroDia = fechaDe(v.llegada) !== fechaDe(v.salida)
              return (
                <article className="tarjeta" key={v.id}>
                  <BusImg nombre={v.servicio} />
                  <h3>{v.servicio}</h3>
                  <p>Salida: {horaDe(v.salida)}</p>
                  <p>
                    Llegada: {horaDe(v.llegada)}
                    {otroDia ? ' (día siguiente)' : ''}
                  </p>
                  <p>Tarifa: S/ {v.precio}</p>
                  <p>
                    Asientos libres: {v.asientos_libres} de {v.capacidad}
                  </p>
                  <p>
                    <Chip verde>Base de demostración</Chip>
                  </p>
                  <button
                    className="btn btn-primario btn-chico"
                    disabled={sinCupo}
                    onClick={() => verServicio(v.servicio, null, v)}
                  >
                    {sinCupo ? 'Sin asientos suficientes' : 'Ver detalle'}
                  </button>
                </article>
              )
            })}
          </div>
        </>
      )}
    </section>
  )
}

function DetalleServicio({ servicio, hayRuta, volver, irAsientos, elegirRuta }) {
  return (
    <section className="pagina">
      <Pasos actual={3} />
      <h1>Servicio {servicio}</h1>
      <AvisoDatos />

      <div className="tabla-scroll">
        <table>
          <caption>Comparación de demostración</caption>
          <thead>
            <tr>
              <th>Servicio</th>
              <th>Salida</th>
              <th>Tarifa referencial</th>
              <th>Prestaciones</th>
            </tr>
          </thead>
          <tbody>
            {SERVICIOS.map((s) => (
              <tr key={s.nombre} className={s.nombre === servicio ? 'fila-elegida' : ''}>
                <th scope="row">{s.nombre}</th>
                <td>{s.salida} (demo)</td>
                <td>S/ {s.tarifa} (demo)</td>
                <td>{resumenDe(s.nombre)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="texto-suave">Prestaciones tomadas de las capturas de referencia; pendientes de validación del cliente.</p>

      {!hayRuta && (
        <Aviso>Para elegir asientos primero necesitas una ruta. Elígela en «Rutas y destinos».</Aviso>
      )}

      <div className="botones-fila">
        <button className="btn btn-borde" onClick={volver}>
          ← Volver
        </button>
        {hayRuta ? (
          <button className="btn btn-primario" onClick={irAsientos}>
            Elegir asientos
          </button>
        ) : (
          <button className="btn btn-primario" onClick={elegirRuta}>
            Elegir ruta
          </button>
        )}
      </div>
    </section>
  )
}

function Asientos({ cantidad, elegidos, setElegidos, volver, continuar, viajeId, mensaje }) {
  // Con un viaje de la base de datos se leen los asientos reales; sin él, los de demostración.
  const [mapa, setMapa] = useState({
    cargando: Boolean(viajeId),
    ocupados: OCUPADOS,
    total: TOTAL_ASIENTOS,
    fuente: 'demo',
  })

  useEffect(() => {
    if (!viajeId) return undefined
    let activo = true
    obtenerAsientos(viajeId)
      .then((d) =>
        activo &&
        setMapa({
          cargando: false,
          ocupados: d.asientos.filter((x) => x.ocupado).map((x) => x.numero),
          total: d.capacidad,
          fuente: 'api',
        })
      )
      .catch(() => activo && setMapa((m) => ({ ...m, cargando: false, fuente: 'demo' })))
    return () => {
      activo = false
    }
  }, [viajeId])

  function alternar(n) {
    if (mapa.ocupados.includes(n)) return
    if (elegidos.includes(n)) return setElegidos(elegidos.filter((x) => x !== n))
    // Si ya se completó la cantidad, el asiento más antiguo se reemplaza
    const base = elegidos.length >= cantidad ? elegidos.slice(1) : elegidos
    setElegidos([...base, n])
  }

  const filas = []
  for (let n = 1; n <= mapa.total; n += 4) filas.push([n, n + 1, n + 2, n + 3])

  const lista = [...elegidos].sort((a, b) => a - b)

  function boton(n) {
    const ocupado = mapa.ocupados.includes(n)
    const elegido = elegidos.includes(n)
    const clase = ocupado ? 'asiento ocupado' : elegido ? 'asiento elegido' : 'asiento'
    return (
      <button
        key={n}
        type="button"
        className={clase}
        disabled={ocupado || mapa.cargando}
        aria-pressed={elegido}
        aria-label={`Asiento ${n}${ocupado ? ', ocupado' : elegido ? ', seleccionado' : ''}`}
        onClick={() => alternar(n)}
      >
        {n}
      </button>
    )
  }

  return (
    <section className="pagina">
      <Pasos actual={4} />
      <h1>Elige tus asientos</h1>
      {mensaje && <Aviso>{mensaje}</Aviso>}
      <Aviso>
        {mapa.cargando
          ? 'Cargando asientos…'
          : mapa.fuente === 'api'
            ? 'Disponibilidad leída de la base de datos de demostración.'
            : 'Disponibilidad simulada (sin conexión al servidor).'}{' '}
        Debes elegir {cantidad} asiento(s).
      </Aviso>

      <div className="leyenda">
        <span className="chip">☐ Disponible</span>
        <span className="chip">✓ Seleccionado</span>
        <span className="chip">▨ Ocupado</span>
      </div>

      <div className="asientos" role="group" aria-label="Mapa de asientos">
        {filas.map((fila) => (
          <div className="asientos-fila" key={fila[0]}>
            {boton(fila[0])}
            {boton(fila[1])}
            <span className="pasillo" aria-hidden="true" />
            {boton(fila[2])}
            {boton(fila[3])}
          </div>
        ))}
      </div>

      <p>
        Seleccionados: {lista.length ? lista.join(', ') : 'ninguno'} de {cantidad}
      </p>
      <div className="botones-fila">
        <button className="btn btn-borde" onClick={volver}>
          ← Volver
        </button>
        <button className="btn btn-primario" disabled={elegidos.length !== cantidad} onClick={continuar}>
          Continuar
        </button>
      </div>
    </section>
  )
}

function DatosPasajero({ datos, setDatos, volver, continuar, guardando, errorServidor }) {
  const [errores, setErrores] = useState({})

  function enviar(event) {
    event.preventDefault()
    const e = {}
    if (!datos.nombre.trim()) e.nombre = 'Escribe un nombre (puede ser ficticio).'
    if (!/^\d{8}$/.test(datos.documento.trim())) e.documento = 'Escribe un documento ficticio de 8 dígitos.'
    setErrores(e)
    if (Object.keys(e).length === 0) continuar()
  }

  return (
    <section className="pagina">
      <Pasos actual={5} />
      <h1>Datos del pasajero (ficticios)</h1>
      <AvisoSimulacion />
      <form className="panel formulario" onSubmit={enviar} noValidate>
        <label className="campo">
          Nombre ficticio
          <input
            className={errores.nombre ? 'invalido' : ''}
            value={datos.nombre}
            onChange={(e) => setDatos({ ...datos, nombre: e.target.value })}
          />
          <ErrorCampo texto={errores.nombre} />
        </label>
        <label className="campo">
          N.º de documento ficticio (8 dígitos)
          <input
            className={errores.documento ? 'invalido' : ''}
            value={datos.documento}
            inputMode="numeric"
            maxLength={8}
            onChange={(e) => setDatos({ ...datos, documento: e.target.value.replace(/\D/g, '') })}
          />
          <ErrorCampo texto={errores.documento} />
        </label>
        <p className="texto-suave">No escribas datos personales reales.</p>
        <ErrorCampo texto={errorServidor} />
        <div className="botones-fila">
          <button type="button" className="btn btn-borde" onClick={volver}>
            ← Volver
          </button>
          <button type="submit" className="btn btn-primario" disabled={guardando}>
            {guardando ? 'Guardando reserva…' : 'Ver resumen de simulación'}
          </button>
        </div>
      </form>
    </section>
  )
}

function Resumen({ busqueda, servicio, viaje, asientos, guardada, volver, nueva, irPago }) {
  const s = SERVICIOS.find((x) => x.nombre === servicio)
  const tarifa = viaje ? viaje.precio : s.tarifa
  const lista = [...asientos].sort((a, b) => a - b).join(', ')
  return (
    <section className="pagina">
      <Pasos actual={5} />
      <h1>Resumen de simulación</h1>
      <AvisoSimulacion />
      {guardada && (
        <Aviso>
          Reserva simulada <strong>{guardada.codigo}</strong> guardada en la base de datos de demostración:
          estos asientos aparecerán ocupados en nuevas búsquedas de este viaje. No se genera boleto ni pago.
        </Aviso>
      )}
      {viaje && !guardada && (
        <Aviso>No se pudo guardar en la base de datos (sin conexión): la simulación solo existe en pantalla.</Aviso>
      )}
      <div className="panel">
        <dl className="resumen">
          <dt>Ruta</dt>
          <dd>
            {busqueda.origen} → {busqueda.destino}
          </dd>
          <dt>Fecha</dt>
          <dd>{busqueda.fecha || 'Sin elegir'}</dd>
          {viaje && (
            <>
              <dt>Salida</dt>
              <dd>
                {fechaDe(viaje.salida)} a las {horaDe(viaje.salida)}
              </dd>
            </>
          )}
          <dt>Servicio</dt>
          <dd>{servicio}</dd>
          <dt>Asientos (simulados)</dt>
          <dd>{lista}</dd>
          <dt>Precio referencial</dt>
          <dd>
            S/ {tarifa * busqueda.pasajeros}
            {busqueda.pasajeros > 1 ? ` (S/ ${tarifa} × ${busqueda.pasajeros})` : ''}{' '}
            <Chip>Dato de demostración</Chip>
          </dd>
        </dl>
      </div>
      <div className="botones-fila">
        <button className="btn btn-borde" onClick={volver}>
          ← Corregir datos
        </button>
        <button className="btn btn-borde" onClick={irPago}>
          Ir a pago (maqueta)
        </button>
        <button className="btn btn-primario" onClick={nueva}>
          Nueva simulación
        </button>
      </div>
    </section>
  )
}

/* =====================================================
   Panel administrativo (demo)
   ===================================================== */
function Admin({ consultas, simulaciones, noticias, setNoticias }) {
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
    <section className="pagina">
      <h1>Panel administrativo (demo)</h1>
      <Aviso>
        Acceso de demostración sin contraseña. Los datos viven en memoria y se pierden al recargar
        la página.
      </Aviso>

      <h2 className="subtitulo">Bandeja de atención al cliente</h2>
      {consultas.length === 0 ? (
        <div className="panel">
          <p>Aún no hay consultas, quejas ni reclamos registrados.</p>
        </div>
      ) : (
        <div className="tabla-scroll">
          <table>
            <thead>
              <tr>
                <th>Tipo</th>
                <th>Nombre</th>
                <th>Mensaje</th>
              </tr>
            </thead>
            <tbody>
              {consultas.map((c) => (
                <tr key={c.id}>
                  <td>{c.tipo}</td>
                  <td>{c.nombre}</td>
                  <td>{c.mensaje}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2 className="subtitulo">Simulaciones de reserva</h2>
      {simulaciones.length === 0 ? (
        <div className="panel">
          <p>Aún no hay simulaciones. Completa los cinco pasos desde el inicio.</p>
        </div>
      ) : (
        <div className="tabla-scroll">
          <table>
            <thead>
              <tr>
                <th>Código</th>
                <th>Ruta</th>
                <th>Fecha</th>
                <th>Servicio</th>
                <th>Asientos</th>
                <th>Precio ref. (S/)</th>
              </tr>
            </thead>
            <tbody>
              {simulaciones.map((r) => (
                <tr key={r.codigo}>
                  <td>{r.codigo}</td>
                  <td>{r.ruta}</td>
                  <td>{r.fecha}</td>
                  <td>{r.servicio}</td>
                  <td>{r.asientos}</td>
                  <td>{r.precio}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2 className="subtitulo">Noticias</h2>
      <form className="panel formulario" onSubmit={agregar} noValidate>
        <label className="campo">
          Título del artículo (ficticio)
          <input
            className={error ? 'invalido' : ''}
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
          />
          <ErrorCampo texto={error} />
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
            <button
              className="btn btn-borde btn-chico"
              onClick={() => setNoticias(noticias.filter((x) => x.id !== n.id))}
            >
              Eliminar
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

/* =====================================================
   Aplicación
   ===================================================== */
const BUSQUEDA_INICIAL = { origen: 'Lima', destino: '', fecha: '', tipo: 'Solo ida', pasajeros: 1 }

function App() {
  const [vista, setVista] = useState('inicio')
  const [desde, setDesde] = useState('inicio') // pestaña de origen del flujo
  const [busqueda, setBusqueda] = useState(BUSQUEDA_INICIAL)
  const [servicio, setServicio] = useState(null)
  const [viaje, setViaje] = useState(null) // viaje elegido de la base de datos (si existe)
  const [reserva, setReserva] = useState(null) // reserva simulada guardada: { viajeId, ids, codigo }
  const [guardando, setGuardando] = useState(false)
  const [errorReserva, setErrorReserva] = useState('')
  const [mensajeAsientos, setMensajeAsientos] = useState('')
  const [asientos, setAsientos] = useState([])
  const [pasajeroSim, setPasajeroSim] = useState({ nombre: '', documento: '' })
  const [sesion, setSesion] = useState(null)
  const [noticias, setNoticias] = useState(NOTICIAS_INICIALES)
  const [consultas, setConsultas] = useState([])
  const [simulaciones, setSimulaciones] = useState([])

  function irA(id) {
    setVista(id)
    window.scrollTo({ top: 0 })
  }

  function reiniciarFlujo() {
    setServicio(null)
    setViaje(null)
    setReserva(null)
    setErrorReserva('')
    setMensajeAsientos('')
    setAsientos([])
    setPasajeroSim({ nombre: '', documento: '' })
  }

  // Desde el buscador de inicio
  function buscar() {
    reiniciarFlujo()
    setDesde('inicio')
    irA('resultados')
  }

  // Desde cualquier botón "Simular viaje" / "Ver viajes de muestra"
  function simular(ciudad, origenPestana) {
    reiniciarFlujo()
    setBusqueda({ ...busqueda, origen: 'Lima', destino: ciudad })
    setDesde(origenPestana)
    irA('resultados')
  }

  function verServicio(nombre, origenPestana, viajeElegido = null) {
    if (servicio !== nombre || viaje?.id !== viajeElegido?.id) {
      setAsientos([])
      setReserva(null)
    }
    setServicio(nombre)
    setViaje(viajeElegido)
    if (origenPestana) setDesde(origenPestana)
    irA('servicio')
  }

  async function confirmarResumen() {
    const s = SERVICIOS.find((x) => x.nombre === servicio)
    const tarifa = viaje ? viaje.precio : s.tarifa
    const lista = [...asientos].sort((x, y) => x - y)
    let codigo = 'SIM-' + String(simulaciones.length + 1).padStart(3, '0')
    setErrorReserva('')

    // Con un viaje de la base de datos, la reserva simulada se guarda para ocupar los asientos.
    if (viaje) {
      setGuardando(true)
      try {
        const r = await crearReserva({
          viajeId: viaje.id,
          asientos: lista,
          pasajero: pasajeroSim,
          reemplazar: reserva && reserva.viajeId === viaje.id ? reserva.ids : [],
        })
        codigo = r.codigo
        setReserva({ viajeId: viaje.id, ids: r.reservas, codigo: r.codigo })
      } catch (e) {
        setGuardando(false)
        if (e.status === 409) {
          setMensajeAsientos(`${e.message} Elige otros asientos.`)
          setAsientos([])
          irA('asientos')
          return
        }
        if (e.status && e.status < 500) {
          setErrorReserva(e.message)
          return
        }
        setReserva(null) // sin conexión: se continúa solo en pantalla
      }
      setGuardando(false)
    }

    setSimulaciones([
      {
        codigo,
        ruta: `${busqueda.origen} → ${busqueda.destino}`,
        fecha: busqueda.fecha || 'Sin elegir',
        servicio,
        asientos: lista.join(', '),
        precio: tarifa * busqueda.pasajeros,
      },
      ...simulaciones,
    ])
    irA('resumen')
  }

  const paso = PASO_DE_VISTA[vista]
  const pestanaActiva = paso ? desde : vista

  return (
    <>
      <Cabecera activa={pestanaActiva} irA={irA} />
      <main>
        {vista === 'inicio' && (
          <Inicio
            busqueda={busqueda}
            setBusqueda={setBusqueda}
            onBuscar={buscar}
            simular={simular}
            irA={irA}
          />
        )}
        {vista === 'nosotros' && <QuienesSomos />}
        {vista === 'servicios' && <Servicios verServicio={verServicio} />}
        {vista === 'rutas' && (
          <Rutas
            simular={simular}
            usarComoOrigen={() => {
              setBusqueda({ ...busqueda, origen: 'Lima' })
              irA('inicio')
            }}
          />
        )}
        {vista === 'agencias' && <Agencias />}
        {vista === 'noticias' && <Noticias noticias={noticias} />}
        {vista === 'pasajero' && <Pasajero sesion={sesion} setSesion={setSesion} simular={simular} />}
        {vista === 'atencion' && (
          <Atencion
            registrarConsulta={(c) => setConsultas([{ id: Date.now(), ...c }, ...consultas])}
          />
        )}

        {vista === 'resultados' && <Resultados busqueda={busqueda} verServicio={verServicio} />}
        {vista === 'servicio' && servicio && (
          <DetalleServicio
            servicio={servicio}
            hayRuta={Boolean(busqueda.destino)}
            volver={() => irA(busqueda.destino ? 'resultados' : desde)}
            irAsientos={() => irA('asientos')}
            elegirRuta={() => irA('rutas')}
          />
        )}
        {vista === 'asientos' && (
          <Asientos
            cantidad={busqueda.pasajeros}
            viajeId={viaje?.id}
            mensaje={mensajeAsientos}
            elegidos={asientos}
            setElegidos={setAsientos}
            volver={() => irA('servicio')}
            continuar={() => {
              setMensajeAsientos('')
              irA('datos')
            }}
          />
        )}
        {vista === 'datos' && (
          <DatosPasajero
            datos={pasajeroSim}
            setDatos={setPasajeroSim}
            volver={() => irA('asientos')}
            continuar={confirmarResumen}
            guardando={guardando}
            errorServidor={errorReserva}
          />
        )}
        {vista === 'resumen' && (
          <Resumen
            busqueda={busqueda}
            servicio={servicio}
            viaje={viaje}
            asientos={asientos}
            guardada={reserva}
            volver={() => irA('datos')}
            irPago={() => irA('pago')}
            nueva={() => {
              reiniciarFlujo()
              setBusqueda(BUSQUEDA_INICIAL)
              setDesde('inicio')
              irA('inicio')
            }}
          />
        )}

        {vista === 'contacto' && <Contacto />}
        {vista === 'pago' && (
          <Pago
            busqueda={busqueda}
            servicio={servicio}
            tarifa={viaje?.precio}
            asientos={asientos}
            volver={() => irA('resumen')}
          />
        )}

        {vista === 'admin' && (
          <Admin
            consultas={consultas}
            simulaciones={simulaciones}
            noticias={noticias}
            setNoticias={setNoticias}
          />
        )}
      </main>
      <Pie irA={irA} />
    </>
  )
}

export default App
