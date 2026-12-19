// Rol administrador: acceso, confirmación de pagos y control de viajes.
import { test, expect } from '@playwright/test'
import { API, credencialesAdmin, documentoUnico, ipUnica, viajeConAsientos, reservar, pagar } from './helpers.js'

test('sin sesión de administrador la API responde 401', async ({ request }) => {
  const r = await request.get(`${API}/admin/resumen`)
  expect(r.status()).toBe(401)
})

test('contraseña incorrecta muestra error', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Acceso administración' }).click()
  await page.getByLabel('Usuario').fill('admin')
  await page.getByLabel('Contraseña').fill('clave-incorrecta')
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByText('Usuario o contraseña incorrectos.')).toBeVisible()
})

test('el administrador confirma un pago pendiente y revisa viajes', async ({ page, request }) => {
  // Pago con Plin (queda PENDIENTE)
  const { viaje, libres } = await viajeConAsientos(request, { destino: 'Piura' })
  const documento = documentoUnico()
  const r = await reservar(request, { viaje, asientos: [libres[0]], documento })
  const p = await pagar(request, { reservas: r.datos.reservas, documento, metodo: 'PLIN' }, ipUnica())
  expect(p.datos.estado).toBe('PENDIENTE')

  const { usuario, clave } = credencialesAdmin()
  await page.goto('/')
  await page.getByRole('button', { name: 'Acceso administración' }).click()
  await page.getByLabel('Usuario').fill(usuario)
  await page.getByLabel('Contraseña').fill(clave)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByRole('heading', { name: 'Panel de administración' })).toBeVisible()
  await expect(page.getByText('Rol: ADMIN')).toBeVisible()

  await page.getByRole('tab', { name: 'Reservas y pagos' }).click()
  await page.getByLabel(/Buscar \(reserva/).fill(p.datos.numero)
  await page.getByRole('button', { name: 'Filtrar' }).click()
  const fila = page.getByRole('row', { name: new RegExp(p.datos.numero) })
  await expect(fila).toContainText('PENDIENTE')
  page.once('dialog', (d) => d.accept())
  await fila.getByRole('button', { name: 'Confirmar pago' }).click()
  await expect(fila).toContainText('PAGADO')

  // Viajes y unidades: ocupación y control de llegada
  await page.getByRole('tab', { name: 'Viajes y unidades' }).click()
  await expect(page.getByText(/\d+ salida\(s\)/)).toBeVisible()
  await expect(page.locator('.tabla-admin tbody tr').first()).toBeVisible()
})

test('las solicitudes de devolución llegan al administrador', async ({ page, request }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Atención al cliente' }).first().click()
  await page.getByLabel('Tipo').selectOption('DEVOLUCION')
  await page.getByLabel(/N\.º de reserva o boleta/).fill('RES-1')
  await page.getByLabel('Nombre (ficticio)').fill('Cliente Prueba')
  await page.getByLabel('Mensaje').fill('Solicito la devolución de mi pasaje de prueba.')
  await page.getByRole('button', { name: 'Enviar' }).click()
  await expect(page.getByText(/Solicitud SOL-\d+ registrada/)).toBeVisible()

  const { usuario, clave } = credencialesAdmin()
  const login = await (await request.post(`${API}/admin/login`, { data: { usuario, clave } })).json()
  const lista = await (await request.get(`${API}/admin/solicitudes`, {
    params: { tipo: 'DEVOLUCION' }, headers: { Authorization: `Bearer ${login.datos.token}` },
  })).json()
  expect(lista.datos.some((s) => s.nombre === 'Cliente Prueba')).toBe(true)
})
