// Validación del pago simulado: tarjeta de prueba, datos que viajan al servidor y monto calculado en el servidor.
import { test, expect } from '@playwright/test'
import { API, documentoUnico, ipUnica, viajeConAsientos, reservar, pagar } from './helpers.js'

test.describe('validación de pago (simulado)', () => {
  test('tarjeta: valida Luhn y nunca envía el número completo ni el CVV', async ({ page }) => {
    await page.setExtraHTTPHeaders({ 'X-Demo-IP': ipUnica() })
    await page.goto('/')
    const destino = page.getByRole('combobox', { name: 'Destino' })
    await destino.fill('Cusco')
    await page.getByRole('option', { name: /Cusco/ }).click()
    await page.getByRole('button', { name: 'Mañana' }).click()
    await page.getByRole('button', { name: /Buscar/ }).click()
    await page.getByTestId('viaje').getByRole('button', { name: 'Ver detalle' }).first().click()
    await page.getByRole('button', { name: 'Elegir asientos' }).click()
    await page.locator('.asiento:not(.ocupado):not([disabled])').first().click()
    await page.getByRole('button', { name: 'Continuar' }).click()
    await page.getByLabel('Nombre ficticio').fill('Tarjeta Prueba')
    await page.getByLabel(/documento ficticio/).fill(documentoUnico())
    await page.getByLabel(/Número de celular/).fill('987654321')
    await page.getByRole('button', { name: /Ver resumen/ }).click()
    await page.getByRole('button', { name: 'Continuar al pago' }).click()

    // Número inválido -> error y no se envía nada
    await page.getByLabel('Número de tarjeta').fill('4242 4242 4242 4241')
    await page.getByLabel(/Nombre del titular/).fill('PRUEBA')
    await page.getByLabel('Vencimiento').fill('1230')
    await page.getByLabel('CVV').fill('123')
    await page.getByLabel(/Entiendo que es un pago de prueba/).check()
    await page.getByRole('button', { name: /Pagar/ }).click()
    await expect(page.getByText(/Número no válido/)).toBeVisible()

    // Número de prueba válido
    await page.getByLabel('Número de tarjeta').fill('4242 4242 4242 4242')
    const peticion = page.waitForRequest((r) => r.url().endsWith('/api/pagos') && r.method() === 'POST')
    await page.getByRole('button', { name: /Pagar/ }).click()
    const cuerpo = (await peticion).postDataJSON()
    expect(cuerpo.datos).toEqual({ marca: 'VISA', ultimos4: '4242', mes: 12, anio: 2030 })
    expect(JSON.stringify(cuerpo)).not.toContain('4242424242424242')
    expect(JSON.stringify(cuerpo)).not.toContain('"123"')
    expect(cuerpo).not.toHaveProperty('amount_cents')

    // Tarjeta queda PENDIENTE (la confirma el administrador)
    await expect(page.getByTestId('estado-pago')).toHaveText('PENDIENTE DE CONFIRMACIÓN')
    await expect(page.getByTestId('referencia')).toHaveText(/^pi_sim_[0-9a-f]{16}$/)
    await expect(page.getByTestId('metodo')).toContainText('•••• 4242')
  })

  test('el monto se recalcula en el servidor (se ignora el enviado)', async ({ request }) => {
    const { viaje, libres } = await viajeConAsientos(request)
    const documento = documentoUnico()
    const r = await reservar(request, { viaje, asientos: libres.slice(0, 2), documento })
    expect(r.status).toBe(201)
    expect(r.datos.amount_cents).toBe(Math.round(viaje.precio * 100) * 2)

    const p = await pagar(request, { reservas: r.datos.reservas, documento, metodo: 'EFECTIVO', amount_cents: 1, monto: 0.01 }, ipUnica())
    expect(p.status).toBe(201)
    expect(p.datos.amount_cents).toBe(Math.round(viaje.precio * 100) * 2)
    expect(p.datos.estado).toBe('PAGADO')
  })

  test('el servidor rechaza el número completo de tarjeta', async ({ request }) => {
    const { viaje, libres } = await viajeConAsientos(request)
    const documento = documentoUnico()
    const r = await reservar(request, { viaje, asientos: [libres[0]], documento })
    const p = await pagar(request, {
      reservas: r.datos.reservas, documento, metodo: 'TARJETA',
      datos: { marca: 'VISA', ultimos4: '4242', mes: 12, anio: 2030, numero: '4242424242424242' },
    }, ipUnica())
    expect(p.status).toBe(400)
    expect(p.error).toMatch(/No envíes el número completo/)
  })

  test('solo el dueño (documento) puede pagar o ver la boleta', async ({ request }) => {
    const { viaje, libres } = await viajeConAsientos(request)
    const documento = documentoUnico()
    const r = await reservar(request, { viaje, asientos: [libres[0]], documento })
    const ajeno = await pagar(request, { reservas: r.datos.reservas, documento: '00000001', metodo: 'EFECTIVO' }, ipUnica())
    expect(ajeno.status).toBe(404)

    const p = await pagar(request, { reservas: r.datos.reservas, documento, metodo: 'YAPE' }, ipUnica())
    expect(p.datos.estado).toBe('PENDIENTE')
    expect(p.datos.referencia).toMatch(/^YAPE-\d{8}$/)
    const ver = await request.get(`${API}/pagos/comprobante/${p.datos.numero}`, { params: { documento: '00000001' } })
    expect(ver.status()).toBe(404)
  })

  test('un asiento reservado ya no se puede tomar por otra persona', async ({ request }) => {
    const { viaje, libres } = await viajeConAsientos(request)
    const a = await reservar(request, { viaje, asientos: [libres[0]], documento: documentoUnico() })
    expect(a.status).toBe(201)
    const b = await reservar(request, { viaje, asientos: [libres[0]], documento: documentoUnico() })
    expect(b.status).toBe(409)
  })

  test('no se puede buscar ni reservar una fecha pasada', async ({ request }) => {
    const r = await request.get(`${API}/viajes`, { params: { origen: 'Lima', destino: 'Cusco', fecha: '2020-01-01' } })
    expect(r.status()).toBe(400)
    expect((await r.json()).error).toMatch(/ya pasó/)
  })
})
