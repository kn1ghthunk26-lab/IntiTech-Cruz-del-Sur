// Flujo completo de reserva: buscar por destino -> salida -> asiento -> datos -> pago en efectivo -> boleta.
import { test, expect } from '@playwright/test'
import { documentoUnico, ipUnica } from './helpers.js'

test('reserva completa con pago en efectivo genera boleta PAGADA', async ({ page }) => {
  // IP ficticia propia: así los pagos de otras pruebas no suman al puntaje de fraude
  await page.setExtraHTTPHeaders({ 'X-Demo-IP': ipUnica() })
  await page.goto('/')

  // Buscador: se escribe el destino y se elige de las sugerencias
  const destino = page.getByRole('combobox', { name: 'Destino' })
  await destino.fill('arequ')
  await page.getByRole('option', { name: /Arequipa/ }).click()
  await expect(destino).toHaveValue('Arequipa')
  await page.getByRole('button', { name: 'Mañana' }).click()
  await page.getByRole('button', { name: /Buscar/ }).click()

  // Resultados
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Lima → Arequipa')
  const primera = page.getByTestId('viaje').filter({ has: page.getByRole('button', { name: 'Ver detalle' }) }).first()
  await primera.getByRole('button', { name: 'Ver detalle' }).click()
  await page.getByRole('button', { name: 'Elegir asientos' }).click()

  // Asientos: se elige el primero libre
  await expect(page.getByText('Disponibilidad leída de la base de datos')).toBeVisible()
  const libre = page.locator('.asiento:not(.ocupado):not([disabled])').first()
  const numero = (await libre.textContent()).trim()
  await libre.click()
  await page.getByRole('button', { name: 'Continuar' }).click()

  // Datos ficticios
  await page.getByLabel('Nombre ficticio').fill('Prueba Playwright')
  await page.getByLabel(/documento ficticio/).fill(documentoUnico())
  await page.getByLabel(/Número de celular/).fill('987654321')
  await page.getByRole('button', { name: /Ver resumen/ }).click()
  await expect(page.getByText(/Reserva simulada RES-\d+/)).toBeVisible()
  await page.getByRole('button', { name: 'Continuar al pago' }).click()

  // Pago en efectivo (simulado)
  await page.getByText('Pago en efectivo', { exact: true }).click()
  await page.getByLabel(/Entiendo que es un pago de prueba/).check()
  await page.getByRole('button', { name: /Pagar S\/ .* \(simulado\)/ }).click()

  // Boleta
  await expect(page.getByTestId('estado-pago')).toHaveText('PAGADO')
  await expect(page.getByTestId('numero-boleta')).toHaveText(/^B001-\d{6}$/)
  await expect(page.getByTestId('numero-reserva')).toHaveText(/^RES-\d+$/)
  await expect(page.getByTestId('referencia')).toHaveText(/^CIP-\d{9}$/)
  await expect(page.getByTestId('monto')).toHaveText(/^S\/ \d+\.\d{2}$/)
  await expect(page.getByTestId('metodo')).toHaveText('Pago en efectivo')
  await expect(page.locator(".boleta-datos")).toContainText(numero)

  // Marca del equipo desarrollador al final de la página
  await expect(page.locator('.marca-dev')).toContainText('IntiTech')
})

test('el buscador no permite fechas pasadas', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Elegir/ }).click()
  const fecha = page.getByLabel('Fecha de viaje')
  const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' })
  await expect(fecha).toHaveAttribute('min', hoy)
})
