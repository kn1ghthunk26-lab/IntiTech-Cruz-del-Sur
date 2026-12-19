// Casos límite de la detección de fraude (demostración, sin pagos reales).
// Reglas: >3 intentos IP/10 min +20, >5 +40; >=2 en 1 min +30; país extranjero +15, sospechoso +45.
// Desde 70 puntos el pago queda EN_REVISION.
import { test, expect } from '@playwright/test'
import { documentoUnico, ipUnica, viajeConAsientos, reservar, pagar, loginAdmin, API } from './helpers.js'

async function intentosFallidos(request, ip, n) {
  for (let i = 0; i < n; i++) {
    // Reserva inexistente: cuenta como intento (resultado ERROR) para esa IP
    await pagar(request, { reservas: ['999999999'], documento: documentoUnico(), metodo: 'EFECTIVO' }, ip)
  }
}

async function pagoNuevo(request, ip, extra = {}) {
  const { viaje, libres } = await viajeConAsientos(request, { destino: 'Trujillo' })
  const documento = documentoUnico()
  const r = await reservar(request, { viaje, asientos: [libres[0]], documento })
  return pagar(request, { reservas: r.datos.reservas, documento, metodo: 'EFECTIVO', ...extra }, ip)
}

test.describe('detección de fraude', () => {
  test('compra normal: riesgo bajo, efectivo queda PAGADO', async ({ request }) => {
    const p = await pagoNuevo(request, ipUnica())
    expect(p.datos.estado).toBe('PAGADO')
  })

  test('país sospechoso solo (45 puntos) no llega a revisión', async ({ request }) => {
    const p = await pagoNuevo(request, ipUnica(), { pais: 'XX' })
    expect(p.datos.estado).toBe('PAGADO')
  })

  test('3 intentos previos (solo intentos rápidos, 30 puntos) no llega a revisión', async ({ request }) => {
    const ip = ipUnica()
    await intentosFallidos(request, ip, 3)
    const p = await pagoNuevo(request, ip)
    expect(p.datos.estado).toBe('PAGADO')
  })

  test('6 intentos rápidos desde la misma IP (70 puntos, umbral exacto) pasa a EN_REVISION', async ({ request }) => {
    const ip = ipUnica()
    await intentosFallidos(request, ip, 6)
    const p = await pagoNuevo(request, ip)
    expect(p.datos.estado).toBe('EN_REVISION')
  })

  test('el administrador ve el pago en revisión y puede rechazarlo (libera el asiento)', async ({ request }) => {
    const ip = ipUnica()
    await intentosFallidos(request, ip, 6)
    const p = await pagoNuevo(request, ip, { pais: 'KP' })
    expect(p.datos.estado).toBe('EN_REVISION')

    const token = await loginAdmin(request)
    const auth = { Authorization: `Bearer ${token}` }
    const lista = await (await request.get(`${API}/admin/reservas`, { params: { estado: 'EN_REVISION', texto: p.datos.numero }, headers: auth })).json()
    const fila = lista.datos.find((f) => f.boleta === p.datos.numero)
    expect(fila.risk_level).toBe('ALTO')
    expect(fila.risk_score).toBe(100)

    const rechazo = await request.post(`${API}/admin/pagos/${fila.id_orden}/rechazar`, { headers: auth, data: { nota: 'Prueba E2E' } })
    expect((await rechazo.json()).datos.payment_status).toBe('RECHAZADO')
  })
})
