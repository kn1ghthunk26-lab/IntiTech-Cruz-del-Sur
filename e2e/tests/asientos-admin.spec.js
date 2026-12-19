// Panel de administrador: asientos por salida, salidas que ya partieron (casi llenas),
// vaciar asientos, devoluciones y cambio de fecha. Todo simulado.
import { test, expect } from '@playwright/test'
import { API, fechaEn, documentoUnico, ipUnica, viajeConAsientos, reservar, pagar, loginAdmin, credencialesAdmin } from './helpers.js'

const CAPTURAS = process.env.CAPTURAS // carpeta opcional para guardar capturas de pantalla

async function entrarAlPanel(page) {
  const { usuario, clave } = credencialesAdmin()
  await page.goto('/')
  await page.getByRole('button', { name: 'Acceso administración' }).click()
  await page.getByLabel('Usuario').fill(usuario)
  await page.getByLabel('Contraseña').fill(clave)
  await page.getByRole('button', { name: 'Entrar' }).click()
}

// Reserva pagada en efectivo de 2 asientos; devuelve su n.º de reserva, boleta y asientos
async function reservaPagada(request, destino = 'Arequipa') {
  const documento = documentoUnico()
  const { viaje, libres } = await viajeConAsientos(request, { destino })
  const asientos = libres.slice(0, 2)
  const r = await reservar(request, { asientos, documento, viaje })
  const p = await pagar(request, { reservas: r.datos.reservas, documento, metodo: 'EFECTIVO' }, ipUnica())
  const boleta = JSON.stringify(p.datos).match(/B001-\d{6}/)[0]
  return { viaje, asientos, reserva: r.datos.codigo, boleta, documento }
}

async function ubicar(request, token, codigo) {
  const r = await request.get(`${API}/admin/reservas/ubicar`, { params: { codigo }, headers: { Authorization: `Bearer ${token}` } })
  return (await r.json()).datos
}

test('una salida que ya partió queda casi llena: de 1 a 3 asientos libres', async ({ request }) => {
  const token = await loginAdmin(request)
  const auth = { Authorization: `Bearer ${token}` }
  const { viaje } = await viajeConAsientos(request, { destino: 'Ica', dias: 4 })
  // El administrador marca que el bus salió
  expect((await request.post(`${API}/admin/viajes/${viaje.id}/salio`, { headers: auth })).status()).toBe(200)
  const m = (await (await request.get(`${API}/admin/viajes/${viaje.id}/asientos`, { headers: auth })).json()).datos
  expect(m.viaje.ya_salio).toBe(true)
  expect(m.viaje.libres).toBeGreaterThanOrEqual(1)
  expect(m.viaje.libres).toBeLessThanOrEqual(3)
  // No se vuelve a llenar si se consulta otra vez
  const otra = (await (await request.get(`${API}/admin/viajes/${viaje.id}/asientos`, { headers: auth })).json()).datos
  expect(otra.viaje.libres).toBe(m.viaje.libres)
})

test('solicitud de cambio: el administrador cambia la fecha de la reserva', async ({ page, request }) => {
  const r = await reservaPagada(request)
  await request.post(`${API}/solicitudes`, {
    data: { tipo: 'CAMBIO', nombre: 'Cambio Prueba', codigoReserva: r.boleta, mensaje: 'Necesito viajar otro día, por favor.' },
  })

  await entrarAlPanel(page)
  await page.getByRole('tab', { name: 'Reclamos y solicitudes' }).click()
  const solicitud = page.locator('.solicitud', { hasText: r.boleta }).first()
  await solicitud.getByRole('button', { name: 'Gestionar cambio de fecha' }).click()

  // Se abre la salida con los asientos de la reserva resaltados
  const mapa = page.locator('.asientos-admin')
  await expect(mapa).toBeVisible()
  await expect(mapa.locator('.asiento.resaltado')).toHaveCount(2)
  if (CAPTURAS) await mapa.screenshot({ path: `${CAPTURAS}/1-mapa-admin.png` })
  await mapa.locator('.asiento.resaltado').first().click()
  const detalle = page.getByTestId('detalle-asiento')
  await expect(detalle).toContainText(r.boleta)
  await detalle.getByRole('button', { name: 'Cambiar fecha' }).click()
  await detalle.getByLabel('Nueva fecha').fill(fechaEn(5))
  const salida = detalle.getByLabel('Nueva salida')
  await expect(salida.locator('option').nth(1)).toBeAttached()
  await salida.selectOption({ index: 1 })
  if (CAPTURAS) await detalle.screenshot({ path: `${CAPTURAS}/2-cambio-fecha.png` })
  await detalle.getByRole('button', { name: 'Mover reserva' }).click()
  await expect(page.getByRole('status')).toContainText('Fecha cambiada')

  const token = await loginAdmin(request)
  const ahora = await ubicar(request, token, r.boleta)
  expect(ahora.fecha).toBe(fechaEn(5))
  expect(ahora.asientos).toHaveLength(2)
  // La boleta del cliente sigue válida
  const boleta = await request.get(`${API}/pagos/comprobante/${r.boleta}`, { params: { documento: r.documento } })
  expect(boleta.status()).toBe(200)
})

test('devolución desde el panel: libera los asientos y el pago queda CANCELADO', async ({ page, request }) => {
  const r = await reservaPagada(request, 'Cusco')
  await entrarAlPanel(page)
  await page.getByRole('tab', { name: 'Viajes y unidades' }).click()
  await page.getByLabel(/N\.º de reserva o boleta/).fill(r.reserva)
  await page.getByRole('button', { name: 'Abrir reserva' }).click()
  const mapa = page.locator('.asientos-admin')
  await mapa.locator('.asiento.resaltado').first().click()
  page.once('dialog', (d) => d.accept())
  await page.getByRole('button', { name: 'Devolución (toda la reserva)' }).click()
  await expect(page.getByRole('status')).toContainText(`liberaron los asientos ${r.asientos.join(', ')}`)
  // Los asientos devueltos quedan libres
  for (const n of r.asientos) await expect(mapa.getByRole('button', { name: `Asiento ${n}, libre` })).toBeVisible()

  const token = await loginAdmin(request)
  const lista = await (await request.get(`${API}/admin/reservas`, {
    params: { texto: r.documento }, headers: { Authorization: `Bearer ${token}` },
  })).json()
  expect(JSON.stringify(lista.datos)).toContain('CANCELADO')
})

test('vaciar un asiento ocupado de una salida', async ({ page }) => {
  await entrarAlPanel(page)
  await page.getByRole('tab', { name: 'Viajes y unidades' }).click()
  await page.getByLabel('Fecha', { exact: true }).fill(fechaEn(3))
  await page.getByRole('button', { name: 'Ver', exact: true }).click()
  await page.getByRole('button', { name: 'Ver asientos' }).first().click()

  const ocupacion = page.getByTestId('ocupacion-admin')
  const antes = Number((await ocupacion.textContent()).match(/(\d+) libre/)[1])
  await page.locator('.asientos-admin .asiento.ocupado').first().click()
  page.once('dialog', (d) => d.accept())
  await page.getByRole('button', { name: 'Vaciar asiento' }).click()
  await expect(page.getByRole('status')).toContainText('vaciado')
  await expect(ocupacion).toContainText(`${antes + 1} libre`)
})
