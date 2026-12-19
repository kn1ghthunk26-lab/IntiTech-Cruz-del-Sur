import { soles, fechaDe, horaDe } from '../../api'
import { PASOS } from '../../data'
import { nombreMetodo } from './formatos'

const ESTADO = {
  PAGADO: { texto: 'PAGADO', clase: 'estado-ok', nota: 'Pago de prueba registrado como pagado.' },
  PENDIENTE: { texto: 'PENDIENTE DE CONFIRMACIÓN', clase: 'estado-pendiente', nota: 'El pago de prueba queda pendiente hasta que un administrador lo confirme.' },
  EN_REVISION: { texto: 'EN REVISIÓN', clase: 'estado-revision', nota: 'El sistema antifraude (demo) marcó la compra para revisión manual.' },
  RECHAZADO: { texto: 'RECHAZADO', clase: 'estado-mal', nota: 'El administrador rechazó el pago de prueba.' },
  CANCELADO: { texto: 'CANCELADO', clase: 'estado-mal', nota: 'La compra fue cancelada.' },
}

// Boleta / voucher después de una reserva con pago registrado.
export function Comprobante({ datos, instrucciones, nueva }) {
  const e = ESTADO[datos.estado] || { texto: datos.estado, clase: '', nota: '' }
  const pagado = datos.estado === 'PAGADO'
  return (
    <section className="pagina">
      <ol className="pasos no-imprimir" aria-label="Pasos de la simulación">
        {PASOS.map((t, i) => (
          <li key={t} className={i + 1 === 7 ? 'paso activo' : 'paso'} aria-current={i + 1 === 7 ? 'step' : undefined}>
            {t}
          </li>
        ))}
      </ol>

      <article className="boleta" aria-labelledby="boleta-titulo">
        <header className="boleta-cabecera">
          <div>
            <strong className="boleta-empresa">Cruz del Sur — prototipo académico</strong>
            <span>RUC 20000000001 (ficticio)</span>
          </div>
          <div className="boleta-numero">
            <span id="boleta-titulo">{pagado ? 'BOLETA DE VENTA (DEMO)' : 'VOUCHER DE RESERVA (DEMO)'}</span>
            <strong data-testid="numero-boleta">{datos.numero}</strong>
          </div>
        </header>

        <p className={`boleta-estado ${e.clase}`} data-testid="estado-pago">
          {e.texto}
        </p>
        <p className="texto-suave">{e.nota}</p>

        <dl className="boleta-datos">
          <dt>N.º de reserva</dt>
          <dd data-testid="numero-reserva">{datos.numeroReserva}</dd>
          <dt>Monto</dt>
          <dd data-testid="monto">S/ {soles(datos.amount_cents)}</dd>
          <dt>Método de pago</dt>
          <dd data-testid="metodo">
            {nombreMetodo(datos.metodo)}
            {datos.detalle?.ultimos4 ? ` ${datos.detalle.marca} •••• ${datos.detalle.ultimos4}` : ''}
          </dd>
          <dt>N.º de referencia</dt>
          <dd data-testid="referencia">{datos.referencia}</dd>
          <dt>Pasajero</dt>
          <dd>
            {datos.pasajero} · Doc. {datos.documento}
          </dd>
          <dt>Ruta</dt>
          <dd>
            {datos.origen} → {datos.destino}
          </dd>
          <dt>Salida</dt>
          <dd>
            {fechaDe(datos.salida)} a las {horaDe(datos.salida)}
          </dd>
          <dt>Servicio</dt>
          <dd>
            {datos.servicio} · Bus {datos.placa}
          </dd>
          <dt>Asientos</dt>
          <dd>{datos.asientos.join(', ')}</dd>
          <dt>Emitido</dt>
          <dd>
            {fechaDe(datos.emitido)} {horaDe(datos.emitido)}
          </dd>
        </dl>

        {instrucciones && <p className="boleta-nota">{instrucciones}</p>}
        <p className="boleta-nota">
          Documento de DEMOSTRACIÓN sin validez tributaria. No se procesó ningún pago real.
        </p>
      </article>

      <div className="botones-fila no-imprimir">
        <button className="btn btn-borde" onClick={() => window.print()}>
          Imprimir / guardar PDF
        </button>
        <button className="btn btn-primario" onClick={nueva}>
          Nueva búsqueda
        </button>
      </div>
    </section>
  )
}
