import { useEffect, useState } from 'react'
import './App.css'
import './tema.css'
import './responsive.css'
import './styles/mejoras.css'
import { Extras, Contacto } from './Extras'
import { Buscador } from './components/Buscador'
import { MapaBus } from './components/MapaBus'
import { CampoContacto, CamposCuenta } from './components/CamposCuenta'
import { MisViajes } from './components/MisViajes'
import { erroresContacto, erroresCuenta, contactoDe, DATOS_CONTACTO, DATOS_CUENTA } from './cuentas.utils'

// Datos del pasajero al empezar una reserva: contacto por celular y sin cuenta
const PASAJERO_INICIAL = { nombre: '', documento: '', ...DATOS_CONTACTO, crearCuenta: false, ...DATOS_CUENTA }
import { MediosPago, MarcaDesarrollador } from './components/Marca'
import { Pago } from './pages/booking/Pago'
import { Comprobante } from './pages/booking/Comprobante'
import { Admin } from './pages/admin/Admin'
import { CiudadImg } from './Ciudades'
import { Carrusel } from './Carrusel'
import { BusImg, FlotaDetalle } from './Flota'
import { resumenDe } from './flota.utils'
import { buscarViajes, obtenerAsientos, crearReserva, enviarSolicitud, registrarCuenta, loginCuenta, hoyLocal, horaDe, fechaDe, soles } from './api'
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
const PASO_DE_VISTA = { resultados: 2, servicio: 3, asientos: 4, datos: 5, resumen: 5, pago: 6, comprobante: 7 }

/* =====================================================
   Piezas reutilizables
   ===================================================== */
function AvisoSimulacion() {
  return (
    <div className="aviso aviso-rojo">
      <strong>Simulación académica:</strong>
      <span>las reservas y los pagos son de prueba: no se cobra dinero real.</span>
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
          <strong>Prototipo académico.</strong> No es un canal oficial de venta. Las reservas y los
          pagos son simulados: no se cobra dinero real.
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
          <button onClick={() => irA('admin')}>Acceso administración</button>
        </div>
      </div>
      <MarcaDesarrollador />
    </footer>
  )
}

/* =====================================================
   1. Inicio y buscador
   ===================================================== */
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

      <MediosPago />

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
  const [datos, setDatos] = useState({ nombre: '', documento: '', ...DATOS_CONTACTO, ...DATOS_CUENTA })
  const [destinos, setDestinos] = useState([])
  const [errores, setErrores] = useState({})
  const [acceso, setAcceso] = useState({ usuario: '', clave: '' })
  const [errorAcceso, setErrorAcceso] = useState('')
  const [errorRegistro, setErrorRegistro] = useState('')
  const [enviando, setEnviando] = useState(false)

  function alternarDestino(ciudad) {
    setDestinos(destinos.includes(ciudad) ? destinos.filter((d) => d !== ciudad) : [...destinos, ciudad])
  }

  // "cuenta" = { token, usuario } cuando es una cuenta real guardada en la base de datos
  function crearSesion(nombre, ciudades, cuenta = null) {
    setSesion({
      nombre,
      destinos: ciudades,
      cuenta,
      prefs: { viajes: true, recordatorios: true, cambios: false },
      canal: 'Correo',
      notifs: [{ id: 1, texto: 'Bienvenido/a a tu cuenta de demostración.', leida: false }],
    })
  }

  async function iniciarSesion(event) {
    event.preventDefault()
    if (!acceso.usuario.trim() || !acceso.clave) return setErrorAcceso('Escribe tu usuario y contraseña.')
    setEnviando(true)
    setErrorAcceso('')
    try {
      const r = await loginCuenta(acceso.usuario.trim(), acceso.clave)
      crearSesion(r.nombre, [], { token: r.token, usuario: r.usuario })
    } catch (e) {
      setErrorAcceso(e.status ? e.message : 'No hay conexión con el servidor.')
    } finally {
      setEnviando(false)
    }
  }

  async function crearCuenta(event) {
    event.preventDefault()
    const e = {}
    if (!datos.nombre.trim()) e.nombre = 'Escribe un nombre (puede ser ficticio).'
    if (!/^\d{8}$/.test(datos.documento)) e.documento = 'Escribe un documento ficticio de 8 dígitos.'
    Object.assign(e, erroresContacto(datos), erroresCuenta(datos))
    setErrores(e)
    if (Object.keys(e).length) return
    setEnviando(true)
    setErrorRegistro('')
    try {
      await registrarCuenta({
        nombre: datos.nombre.trim(),
        documento: datos.documento,
        ...contactoDe(datos),
        usuario: datos.usuario,
        clave: datos.clave,
      })
      const r = await loginCuenta(datos.usuario, datos.clave)
      crearSesion(r.nombre, destinos, { token: r.token, usuario: r.usuario })
    } catch (err) {
      setErrorRegistro(err.status ? err.message : 'No hay conexión con el servidor.')
    } finally {
      setEnviando(false)
    }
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

        {sesion.cuenta && <MisViajes token={sesion.cuenta.token} usuario={sesion.cuenta.usuario} />}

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

  /* ----- Sin sesión: iniciar sesión o crear cuenta ----- */
  return (
    <section className="pagina">
      <h1>Pasajero frecuente</h1>
      <Aviso>
        Cuenta de demostración: se guarda en la base de datos de prueba, sin envíos reales de correos ni
        mensajes. Usa datos ficticios.
      </Aviso>

      <form className="panel formulario" onSubmit={iniciarSesion} noValidate aria-labelledby="titulo-acceso">
        <h2 className="subtitulo" id="titulo-acceso">Ya tengo cuenta</h2>
        <label className="campo">
          Usuario
          <input
            value={acceso.usuario}
            autoComplete="username"
            autoCapitalize="none"
            onChange={(e) => setAcceso({ ...acceso, usuario: e.target.value })}
          />
        </label>
        <label className="campo">
          Contraseña
          <input
            type="password"
            value={acceso.clave}
            autoComplete="current-password"
            onChange={(e) => setAcceso({ ...acceso, clave: e.target.value })}
          />
        </label>
        <ErrorCampo texto={errorAcceso} />
        <div className="botones-fila">
          <button className="btn btn-primario" type="submit" disabled={enviando}>
            Iniciar sesión
          </button>
        </div>
      </form>

      <form className="panel formulario formulario-ancho" onSubmit={crearCuenta} noValidate aria-labelledby="titulo-registro">
        <h2 className="subtitulo" id="titulo-registro">Crear cuenta</h2>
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
        <CampoContacto datos={datos} setDatos={setDatos} errores={errores} />
        <CamposCuenta datos={datos} setDatos={setDatos} errores={errores} />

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

        <ErrorCampo texto={errorRegistro} />
        <div className="botones-fila">
          <button className="btn btn-primario" type="submit" disabled={enviando}>
            {enviando ? 'Creando cuenta…' : 'Crear cuenta'}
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
const TIPOS_ATENCION = [
  ['CONSULTA', 'Consulta'],
  ['QUEJA', 'Queja'],
  ['RECLAMO', 'Reclamo'],
  ['SUGERENCIA', 'Sugerencia'],
  ['DEVOLUCION', 'Solicitud de devolución'],
  ['CAMBIO', 'Solicitud de cambio'],
]

function Atencion({ registrarConsulta }) {
  const vacio = { tipo: 'CONSULTA', nombre: '', codigoReserva: '', mensaje: '' }
  const [datos, setDatos] = useState(vacio)
  const [errores, setErrores] = useState({})
  const [enviado, setEnviado] = useState('')
  const [enviando, setEnviando] = useState(false)
  const pideCodigo = ['DEVOLUCION', 'CAMBIO'].includes(datos.tipo)

  async function enviar(event) {
    event.preventDefault()
    const e = {}
    if (!datos.nombre.trim()) e.nombre = 'Escribe un nombre (puede ser ficticio).'
    if (datos.mensaje.trim().length < 10) e.mensaje = 'El mensaje debe tener al menos 10 caracteres.'
    if (pideCodigo && !datos.codigoReserva.trim()) e.codigo = 'Indica el número de reserva (RES-…) o de boleta (B001-…).'
    setErrores(e)
    if (Object.keys(e).length > 0) return setEnviado('')
    const limpio = { ...datos, nombre: datos.nombre.trim(), mensaje: datos.mensaje.trim(), codigoReserva: datos.codigoReserva.trim() }
    setEnviando(true)
    try {
      const r = await enviarSolicitud(limpio)
      setEnviado(`Solicitud ${r.numero} registrada. El administrador la verá en su panel.`)
      setDatos(vacio)
    } catch (err) {
      if (err.status && err.status < 500) {
        setErrores({ mensaje: err.message })
      } else {
        // Sin conexión: se guarda solo en pantalla, como antes.
        registrarConsulta(limpio)
        setEnviado('Sin conexión con el servidor: el registro quedó solo en esta pantalla.')
        setDatos(vacio)
      }
    } finally {
      setEnviando(false)
    }
  }

  return (
    <section className="pagina">
      <h1>Atención al cliente</h1>
      <Aviso>
        Formulario de demostración: consultas, quejas, reclamos, sugerencias y pedidos de devolución o
        cambio llegan al panel del administrador. No escribas datos reales.
      </Aviso>
      <form className="panel formulario" onSubmit={enviar} noValidate>
        <label className="campo">
          Tipo
          <select value={datos.tipo} onChange={(e) => setDatos({ ...datos, tipo: e.target.value })}>
            {TIPOS_ATENCION.map(([v, t]) => (
              <option key={v} value={v}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label className="campo">
          N.º de reserva o boleta {pideCodigo ? '' : '(opcional)'}
          <input
            className={errores.codigo ? 'invalido' : ''}
            placeholder="RES-123 o B001-000001"
            value={datos.codigoReserva}
            onChange={(e) => setDatos({ ...datos, codigoReserva: e.target.value.toUpperCase() })}
          />
          <ErrorCampo texto={errores.codigo} />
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
          <button className="btn btn-primario" type="submit" disabled={enviando}>
            {enviando ? 'Enviando…' : 'Enviar'}
          </button>
        </div>
        {enviado && (
          <p className="ok-campo" role="status">
            {enviado}
          </p>
        )}
      </form>
      <p className="texto-suave">
        Las solicitudes se guardan en la base de datos de demostración y las atiende el
        administrador.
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
          todas las ciudades desde hoy hasta 3 meses después. Prueba con otra fecha.
        </Aviso>
      )}

      {!cargando && !fallo && viajes.length > 0 && (
        <>
          <AvisoDatos />
          <div className="grid grid-4">
            {viajes.map((v) => {
              const sinCupo = v.asientos_libres < busqueda.pasajeros
              const salio = v.vendible === false
              const otroDia = fechaDe(v.llegada) !== fechaDe(v.salida)
              return (
                <article className={salio ? 'tarjeta tarjeta-salio' : 'tarjeta'} key={v.id} data-testid="viaje">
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
                    disabled={sinCupo || salio}
                    onClick={() => verServicio(v.servicio, null, v)}
                  >
                    {salio ? 'Venta cerrada: ya salió' : sinCupo ? 'Sin asientos suficientes' : 'Ver detalle'}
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
    asientos: Array.from({ length: TOTAL_ASIENTOS }, (_, i) => ({ numero: i + 1, piso: 1, tipo: null })),
    servicio: null,
    fuente: 'demo',
    vendible: true,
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
          asientos: d.asientos.map(({ numero, piso, tipo }) => ({ numero, piso, tipo })),
          servicio: d.servicio,
          fuente: 'api',
          vendible: d.vendible !== false,
          rutaEstado: d.ruta_estado || 'ACTIVA',
          rutaMotivo: d.ruta_motivo || '',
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
        disabled={ocupado || mapa.cargando || !mapa.vendible}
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
      {!mapa.vendible && (
        <div className="aviso aviso-rojo" role="alert">
          <strong>Venta cerrada:</strong>
          <span>
            {mapa.rutaEstado === 'PAUSADA'
              ? `la ruta está pausada temporalmente${mapa.rutaMotivo ? ` (${mapa.rutaMotivo})` : ''}.`
              : mapa.rutaEstado === 'RETIRADA'
                ? 'esta ruta ya no está disponible.'
                : 'este bus ya salió.'}{' '}
            Vuelve a los resultados y elige otra salida.
          </span>
        </div>
      )}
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

      <MapaBus asientos={mapa.asientos} servicio={mapa.servicio} boton={boton} />

      <p className="asientos-estado" aria-live="polite">
        <strong>
          Asientos elegidos: {lista.length} de {cantidad}
        </strong>
        {lista.length > 0 && <span> (n.º {lista.join(', ')})</span>}
        {lista.length < cantidad && mapa.vendible && (
          <span className="asientos-falta">
            {' '}
            Elige {cantidad - lista.length} asiento{cantidad - lista.length > 1 ? 's' : ''} más para continuar
            {cantidad > 1 ? ` (viajan ${cantidad} pasajeros)` : ''}.
          </span>
        )}
      </p>
      <div className="botones-fila">
        <button className="btn btn-borde" onClick={volver}>
          ← Volver
        </button>
        <button className="btn btn-primario" disabled={elegidos.length !== cantidad || !mapa.vendible} onClick={continuar}>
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
    Object.assign(e, erroresContacto(datos))
    if (datos.crearCuenta) Object.assign(e, erroresCuenta(datos))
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

        <CampoContacto datos={datos} setDatos={setDatos} errores={errores} />

        <label className="check crear-cuenta">
          <input
            type="checkbox"
            checked={datos.crearCuenta}
            onChange={(e) => setDatos({ ...datos, crearCuenta: e.target.checked })}
          />
          Crear una cuenta con usuario y contraseña para ver mis viajes en «Pasajero frecuente»
        </label>
        {datos.crearCuenta && <CamposCuenta datos={datos} setDatos={setDatos} errores={errores} />}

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
          estos asientos aparecerán ocupados en nuevas búsquedas de este viaje hasta la hora de salida.
        </Aviso>
      )}
      {guardada?.cuenta && (
        <Aviso>
          Cuenta <strong>{guardada.cuenta}</strong> lista: entra en «Pasajero frecuente» con tu usuario y contraseña
          para ver tus viajes.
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
          <dt>{guardada ? 'Total a pagar' : 'Precio referencial'}</dt>
          <dd>
            S/ {guardada ? soles(guardada.amount_cents) : tarifa * busqueda.pasajeros}
            {busqueda.pasajeros > 1 ? ` (S/ ${tarifa} × ${busqueda.pasajeros})` : ''}{' '}
            <Chip>{guardada ? 'Calculado por el servidor' : 'Dato de demostración'}</Chip>
          </dd>
        </dl>
      </div>
      <div className="botones-fila">
        <button className="btn btn-borde" onClick={volver}>
          ← Corregir datos
        </button>
        <button className="btn btn-borde" onClick={nueva}>
          Nueva simulación
        </button>
        <button className="btn btn-primario" onClick={irPago} disabled={!guardada}>
          Continuar al pago
        </button>
      </div>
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
  const [pasajeroSim, setPasajeroSim] = useState(PASAJERO_INICIAL)
  const [sesion, setSesion] = useState(null)
  const [noticias, setNoticias] = useState(NOTICIAS_INICIALES)
  const [consultas, setConsultas] = useState([])
  const [simulaciones, setSimulaciones] = useState([])
  const [comprobante, setComprobante] = useState(null) // boleta emitida tras el pago simulado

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
    setPasajeroSim(PASAJERO_INICIAL)
    setComprobante(null)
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
          pasajero: { nombre: pasajeroSim.nombre, documento: pasajeroSim.documento, ...contactoDe(pasajeroSim) },
          cuenta: pasajeroSim.crearCuenta ? { usuario: pasajeroSim.usuario, clave: pasajeroSim.clave } : undefined,
          reemplazar: reserva && reserva.viajeId === viaje.id ? reserva.ids : [],
        })
        codigo = r.codigo
        setReserva({ viajeId: viaje.id, ids: r.reservas, codigo: r.codigo, amount_cents: r.amount_cents, cuenta: r.cuenta })
      } catch (e) {
        setGuardando(false)
        // 409 con lista de asientos = asientos ocupados; otro 409 (p. ej. usuario repetido) se muestra en el formulario
        if (e.status === 409 && Array.isArray(e.detalle)) {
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
            reserva={reserva}
            busqueda={busqueda}
            servicio={servicio}
            viaje={viaje}
            asientos={asientos}
            documento={pasajeroSim.documento}
            volver={() => irA('resumen')}
            onPagado={(c) => {
              setComprobante(c)
              irA('comprobante')
            }}
          />
        )}
        {vista === 'comprobante' && comprobante && (
          <Comprobante
            datos={comprobante}
            instrucciones={comprobante.instrucciones}
            nueva={() => {
              reiniciarFlujo()
              setBusqueda(BUSQUEDA_INICIAL)
              setDesde('inicio')
              irA('inicio')
            }}
          />
        )}

        {vista === 'admin' && (
          <Admin noticias={noticias} setNoticias={setNoticias} consultasLocales={consultas} />
        )}
      </main>
      <Pie irA={irA} />
    </>
  )
}

export default App
