import { useState } from 'react'
import { registrarPago, soles, fechaDe, horaDe } from '../../api'
import { PASOS } from '../../data'
import { luhnValido, marcaDe } from './tarjeta'

const METODOS = [
  { id: 'TARJETA', titulo: 'Tarjeta', texto: 'Crédito o débito' },
  { id: 'YAPE', titulo: 'Yape', texto: 'QR de demostración' },
  { id: 'PLIN', titulo: 'Plin', texto: 'QR de demostración' },
  { id: 'TRANSFERENCIA', titulo: 'Transferencia', texto: 'Cuenta ficticia' },
  { id: 'EFECTIVO', titulo: 'Pago en efectivo', texto: 'Código CIP de prueba' },
]

const PAISES = [
  ['PE', 'Perú'],
  ['CL', 'Chile'],
  ['AR', 'Argentina'],
  ['CO', 'Colombia'],
  ['EC', 'Ecuador'],
  ['US', 'Estados Unidos'],
  ['XX', 'País sospechoso (prueba de fraude)'],
]

/* QR FALSO: dibujo generado a partir de un texto. No contiene datos ni se puede pagar con él. */
export function QrFalso({ semilla, color = '#742284' }) {
  const n = 25
  let h = 2166136261
  for (const ch of semilla) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  const celdas = []
  const esquina = (x, y) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7)
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (esquina(x, y)) continue
      h = Math.imul(h ^ (x * 31 + y), 2654435761)
      if ((h >>> 13) & 1) celdas.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />)
    }
  }
  const marco = (x, y) => (
    <g key={`m${x}${y}`}>
      <rect x={x} y={y} width="7" height="7" />
      <rect x={x + 1} y={y + 1} width="5" height="5" fill="#fff" />
      <rect x={x + 2} y={y + 2} width="3" height="3" />
    </g>
  )
  return (
    <figure className="qr-falso">
      <svg viewBox={`-2 -2 ${n + 4} ${n + 4}`} role="img" aria-label="Código QR de demostración (no válido)">
        <rect x="-2" y="-2" width={n + 4} height={n + 4} fill="#fff" />
        <g fill={color}>
          {celdas}
          {marco(0, 0)}
          {marco(n - 7, 0)}
          {marco(0, n - 7)}
        </g>
      </svg>
      <figcaption>QR de demostración · no escanear · no recibe dinero</figcaption>
    </figure>
  )
}

const formatoTarjeta = (v) => v.replace(/\D/g, '').slice(0, 19).replace(/(\d{4})(?=\d)/g, '$1 ')

function validarTarjeta(t) {
  const e = {}
  const numero = t.numero.replace(/\D/g, '')
  if (!luhnValido(numero)) e.numero = 'Número no válido. Usa la tarjeta de prueba 4242 4242 4242 4242.'
  if (t.titular.trim().length < 3) e.titular = 'Escribe el nombre que aparece en la tarjeta (ficticio).'
  const m = /^(\d{2})\/(\d{2})$/.exec(t.vence)
  if (!m || Number(m[1]) < 1 || Number(m[1]) > 12) e.vence = 'Usa el formato MM/AA.'
  else {
    const hoy = new Date()
    const anio = 2000 + Number(m[2])
    if (anio < hoy.getFullYear() || (anio === hoy.getFullYear() && Number(m[1]) < hoy.getMonth() + 1))
      e.vence = 'La tarjeta está vencida.'
  }
  const largoCvv = marcaDe(numero) === 'AMEX' ? 4 : 3
  if (!new RegExp(`^\\d{${largoCvv}}$`).test(t.cvv)) e.cvv = `El CVV tiene ${largoCvv} dígitos.`
  return e
}

function ErrorTexto({ texto }) {
  if (!texto) return null
  return (
    <p className="error-campo" role="alert">
      <span aria-hidden="true">⚠️</span> {texto}
    </p>
  )
}

export function Pago({ reserva, busqueda, servicio, viaje, asientos, documento, volver, onPagado }) {
  const [metodo, setMetodo] = useState('TARJETA')
  const [tarjeta, setTarjeta] = useState({ numero: '', titular: '', vence: '', cvv: '' })
  const [operacion, setOperacion] = useState('')
  const [banco, setBanco] = useState('BCP')
  const [pais, setPais] = useState('PE')
  const [acepto, setAcepto] = useState(false)
  const [errores, setErrores] = useState({})
  const [enviando, setEnviando] = useState(false)
  const [errorServidor, setErrorServidor] = useState('')

  if (!reserva) {
    return (
      <section className="pagina">
        <h1>Pago</h1>
        <div className="aviso aviso-rojo">
          <strong>Sin conexión con el servidor:</strong>
          <span>la reserva no se guardó, por eso no se puede registrar el pago de prueba.</span>
        </div>
        <button className="btn btn-borde" onClick={volver}>← Volver al resumen</button>
      </section>
    )
  }

  const lista = [...asientos].sort((a, b) => a - b).join(', ')
  const marca = marcaDe(tarjeta.numero)

  async function pagar(event) {
    event.preventDefault()
    const e = metodo === 'TARJETA' ? validarTarjeta(tarjeta) : {}
    if (['YAPE', 'PLIN', 'TRANSFERENCIA'].includes(metodo) && operacion && !/^\d{6,12}$/.test(operacion))
      e.operacion = 'El número de operación (ficticio) tiene entre 6 y 12 dígitos.'
    if (!acepto) e.acepto = 'Confirma que entiendes que es un pago de prueba.'
    setErrores(e)
    if (Object.keys(e).length) return

    // Solo se envían datos NO sensibles: nunca el número completo ni el CVV.
    let datos = {}
    if (metodo === 'TARJETA') {
      const [mes, anio] = tarjeta.vence.split('/').map(Number)
      const digitos = tarjeta.numero.replace(/\D/g, '')
      datos = { marca, ultimos4: digitos.slice(-4), mes, anio: 2000 + anio }
    } else if (metodo === 'TRANSFERENCIA') datos = { banco, numeroOperacion: operacion }
    else if (metodo !== 'EFECTIVO') datos = { numeroOperacion: operacion }

    setEnviando(true)
    setErrorServidor('')
    try {
      const comprobante = await registrarPago({ reservas: reserva.ids, documento, metodo, pais, datos })
      onPagado(comprobante)
    } catch (err) {
      setErrorServidor(err.status ? err.message : 'No se pudo conectar con el servidor. Intenta de nuevo.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <section className="pagina">
      <ol className="pasos" aria-label="Pasos de la simulación">
        {PASOS.map((t, i) => (
          <li key={t} className={i + 1 === 6 ? 'paso activo' : 'paso'} aria-current={i + 1 === 6 ? 'step' : undefined}>
            {t}
          </li>
        ))}
      </ol>
      <h1>Pago</h1>
      <div className="aviso aviso-rojo">
        <strong>Pago de prueba:</strong>
        <span>no se cobra dinero real ni se conecta con bancos, Stripe, Yape o Plin.</span>
      </div>

      <div className="pago-rejilla">
        <aside className="panel pago-resumen">
          <h3>Tu compra</h3>
          <p>
            <strong>{busqueda.origen} → {busqueda.destino}</strong>
          </p>
          <p>{servicio}</p>
          {viaje && (
            <p>
              Salida: {fechaDe(viaje.salida)} · {horaDe(viaje.salida)}
            </p>
          )}
          <p>Asientos: {lista}</p>
          <p>N.º de reserva: {reserva.codigo}</p>
          <p className="pago-total">
            Total: <strong>S/ {soles(reserva.amount_cents)}</strong>
          </p>
          <p className="texto-suave">Monto calculado por el servidor.</p>
        </aside>

        <form className="panel formulario" onSubmit={pagar} noValidate>
          <fieldset className="metodos">
            <legend>Elige cómo pagar</legend>
            <div className="metodos-lista">
              {METODOS.map((m) => (
                <label key={m.id} className={metodo === m.id ? 'metodo activo' : 'metodo'}>
                  <input
                    type="radio"
                    name="metodo"
                    value={m.id}
                    checked={metodo === m.id}
                    onChange={() => {
                      setMetodo(m.id)
                      setErrores({})
                      setOperacion('')
                    }}
                  />
                  <strong>{m.titulo}</strong>
                  <span>{m.texto}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {metodo === 'TARJETA' && (
            <div className="metodo-detalle">
              <div className="tarjeta-visual" aria-hidden="true">
                <span className="tarjeta-marca">{tarjeta.numero ? marca : 'TARJETA'}</span>
                <span className="tarjeta-numero">{formatoTarjeta(tarjeta.numero) || '•••• •••• •••• ••••'}</span>
                <span className="tarjeta-pie">
                  <span>{tarjeta.titular || 'NOMBRE APELLIDO'}</span>
                  <span>{tarjeta.vence || 'MM/AA'}</span>
                </span>
              </div>
              <p className="texto-suave">
                Prueba con <strong>4242 4242 4242 4242</strong>, una fecha futura y cualquier CVV. Solo se envían
                al servidor la marca y los 4 últimos dígitos.
              </p>
              <label className="campo">
                Número de tarjeta
                <input
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="0000 0000 0000 0000"
                  className={errores.numero ? 'invalido' : ''}
                  value={formatoTarjeta(tarjeta.numero)}
                  onChange={(e) => setTarjeta({ ...tarjeta, numero: e.target.value.replace(/\D/g, '') })}
                />
                <ErrorTexto texto={errores.numero} />
              </label>
              <label className="campo">
                Nombre del titular (ficticio)
                <input
                  autoComplete="off"
                  className={errores.titular ? 'invalido' : ''}
                  value={tarjeta.titular}
                  onChange={(e) => setTarjeta({ ...tarjeta, titular: e.target.value.toUpperCase().slice(0, 40) })}
                />
                <ErrorTexto texto={errores.titular} />
              </label>
              <div className="fila-2">
                <label className="campo">
                  Vencimiento
                  <input
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="MM/AA"
                    className={errores.vence ? 'invalido' : ''}
                    value={tarjeta.vence}
                    onChange={(e) => {
                      const d = e.target.value.replace(/\D/g, '').slice(0, 4)
                      setTarjeta({ ...tarjeta, vence: d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d })
                    }}
                  />
                  <ErrorTexto texto={errores.vence} />
                </label>
                <label className="campo">
                  CVV
                  <input
                    type="password"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="123"
                    className={errores.cvv ? 'invalido' : ''}
                    value={tarjeta.cvv}
                    onChange={(e) => setTarjeta({ ...tarjeta, cvv: e.target.value.replace(/\D/g, '').slice(0, 4) })}
                  />
                  <ErrorTexto texto={errores.cvv} />
                </label>
              </div>
            </div>
          )}

          {(metodo === 'YAPE' || metodo === 'PLIN') && (
            <div className="metodo-detalle metodo-qr">
              <QrFalso semilla={`${metodo}-${reserva.codigo}`} color={metodo === 'YAPE' ? '#742284' : '#00a19b'} />
              <div>
                <p>
                  Escanea con {metodo === 'YAPE' ? 'Yape' : 'Plin'} (simulado) y paga <strong>S/ {soles(reserva.amount_cents)}</strong>.
                </p>
                <p className="texto-suave">Celular de prueba: 999 000 000 · Titular: Maqueta Cruz del Sur (ficticio)</p>
                <label className="campo">
                  N.º de operación (opcional, ficticio)
                  <input inputMode="numeric" value={operacion} className={errores.operacion ? 'invalido' : ''}
                    onChange={(e) => setOperacion(e.target.value.replace(/\D/g, '').slice(0, 12))} />
                  <ErrorTexto texto={errores.operacion} />
                </label>
              </div>
            </div>
          )}

          {metodo === 'TRANSFERENCIA' && (
            <div className="metodo-detalle">
              <p>Datos de una cuenta <strong>ficticia</strong> (no transfieras dinero real):</p>
              <dl className="resumen">
                <dt>Banco</dt>
                <dd>Banco de Prueba S.A.</dd>
                <dt>Cuenta corriente en soles</dt>
                <dd>000-0000000-0-00</dd>
                <dt>CCI</dt>
                <dd>000-000-000000000000-00</dd>
              </dl>
              <label className="campo">
                Banco desde el que transfieres
                <select value={banco} onChange={(e) => setBanco(e.target.value)}>
                  <option value="BCP">BCP</option>
                  <option value="BBVA">BBVA</option>
                  <option value="INTERBANK">Interbank</option>
                  <option value="SCOTIABANK">Scotiabank</option>
                  <option value="OTRO">Otro</option>
                </select>
              </label>
              <label className="campo">
                N.º de operación (opcional, ficticio)
                <input inputMode="numeric" value={operacion} className={errores.operacion ? 'invalido' : ''}
                  onChange={(e) => setOperacion(e.target.value.replace(/\D/g, '').slice(0, 12))} />
                <ErrorTexto texto={errores.operacion} />
              </label>
            </div>
          )}

          {metodo === 'EFECTIVO' && (
            <div className="metodo-detalle">
              <p>
                Se genera un <strong>código CIP de prueba</strong>. En esta demostración el pago en efectivo se
                registra como <strong>pagado</strong> y la boleta se emite al instante.
              </p>
            </div>
          )}

          <label className="campo campo-corto">
            País desde donde pagas (demo de detección de fraude)
            <select value={pais} onChange={(e) => setPais(e.target.value)}>
              {PAISES.map(([c, n]) => (
                <option key={c} value={c}>
                  {n}
                </option>
              ))}
            </select>
          </label>

          <label className="check">
            <input type="checkbox" checked={acepto} onChange={(e) => setAcepto(e.target.checked)} />
            Entiendo que es un pago de prueba y que no se cobra dinero real.
          </label>
          <ErrorTexto texto={errores.acepto} />
          <ErrorTexto texto={errorServidor} />

          <div className="botones-fila">
            <button type="button" className="btn btn-borde" onClick={volver}>
              ← Volver al resumen
            </button>
            <button type="submit" className="btn btn-primario" disabled={enviando}>
              {enviando ? 'Registrando…' : `Pagar S/ ${soles(reserva.amount_cents)} (simulado)`}
            </button>
          </div>
        </form>
      </div>
    </section>
  )
}
