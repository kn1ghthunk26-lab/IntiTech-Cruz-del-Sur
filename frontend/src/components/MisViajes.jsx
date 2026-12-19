// "Mis viajes": reservas y boletas de la cuenta del cliente (leídas de la base de datos).
import { useEffect, useState } from 'react'
import { miCuenta, soles, fechaDe, horaDe } from '../api'

const ESTADOS = {
  PAGADO: 'Pagado',
  PENDIENTE: 'Pendiente de confirmación',
  EN_REVISION: 'En revisión',
  RECHAZADO: 'Rechazado',
  CANCELADO: 'Cancelado',
  'SIN PAGO': 'Reservado, sin pago',
}

export function MisViajes({ token, usuario }) {
  const [estado, setEstado] = useState({ cargando: true, datos: null, error: '' })

  useEffect(() => {
    let activo = true
    miCuenta(token)
      .then((datos) => activo && setEstado({ cargando: false, datos, error: '' }))
      .catch((e) => activo && setEstado({ cargando: false, datos: null, error: e.status ? e.message : 'No hay conexión con el servidor.' }))
    return () => {
      activo = false
    }
  }, [token])

  if (estado.cargando) return <p className="texto-suave">Cargando tus viajes…</p>
  if (estado.error) return <p className="error-campo" role="alert">{estado.error}</p>

  const { datos } = estado
  return (
    <section className="mis-viajes" aria-labelledby="titulo-mis-viajes">
      <h2 className="subtitulo" id="titulo-mis-viajes">Mis viajes</h2>
      <p className="texto-suave">
        Usuario <strong>{usuario}</strong> · Documento {datos.documento} · Contacto:{' '}
        {[datos.celular && `📱 ${datos.celular}`, datos.correo && `✉️ ${datos.correo}`].filter(Boolean).join(' · ')}
      </p>
      {datos.viajes.length === 0 ? (
        <div className="panel">
          <p>Todavía no tienes viajes. Reserva uno usando este mismo documento ({datos.documento}).</p>
        </div>
      ) : (
        <div className="tabla-scroll">
          <table className="tabla-admin">
            <thead>
              <tr>
                <th>N.º</th>
                <th>Ruta</th>
                <th>Salida</th>
                <th>Servicio</th>
                <th>Asientos</th>
                <th>Pago</th>
              </tr>
            </thead>
            <tbody>
              {datos.viajes.map((v) => (
                <tr key={v.numero}>
                  <td>{v.numero}</td>
                  <td>
                    {v.origen} → {v.destino}
                  </td>
                  <td>
                    {fechaDe(v.salida)} {horaDe(v.salida)}
                  </td>
                  <td>{v.servicio}</td>
                  <td>{v.asientos.join(', ')}</td>
                  <td>
                    {ESTADOS[v.estado_pago] || v.estado_pago}
                    {v.amount_cents ? ` · S/ ${soles(v.amount_cents)}` : ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
