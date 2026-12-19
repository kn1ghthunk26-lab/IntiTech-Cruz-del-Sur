// Mapa del bus al elegir asientos: conductor, puerta y pisos según la unidad.
import { test, expect } from '@playwright/test'

async function irAAsientos(page, servicio, pasajeros = '1') {
  await page.goto('/')
  const destino = page.getByRole('combobox', { name: 'Destino' })
  await destino.fill('Arequipa')
  await page.getByRole('option', { name: /Arequipa/ }).click()
  await page.getByLabel('Pasajeros').selectOption(pasajeros)
  await page.getByRole('button', { name: 'Mañana' }).click()
  await page.getByRole('button', { name: /Buscar/ }).click()
  const tarjeta = page.getByTestId('viaje').filter({ hasText: servicio }).filter({ has: page.getByRole('button', { name: 'Ver detalle' }) }).first()
  await tarjeta.getByRole('button', { name: 'Ver detalle' }).click()
  await page.getByRole('button', { name: 'Elegir asientos' }).click()
  await expect(page.getByText('Disponibilidad leída de la base de datos')).toBeVisible()
}

test('bus de 2 pisos: muestra ambos pisos, conductor, puerta y escalera', async ({ page }) => {
  await irAAsientos(page, /Cruzero Suite|Cruzero Evolution|Confort Suite/)
  await expect(page.getByText('🚌 Bus de 2 pisos')).toBeVisible()
  await expect(page.getByRole('region', { name: /^Piso 1: 12 asientos/ })).toBeVisible()
  await expect(page.getByRole('region', { name: /^Piso 2: 28 asientos/ })).toBeVisible()
  await expect(page.getByRole('img', { name: 'Conductor' })).toHaveCount(1)
  await expect(page.getByRole('img', { name: 'Puerta' })).toHaveCount(1)
  await expect(page.getByRole('img', { name: 'Escalera al piso 2' })).toBeVisible()
  await expect(page.locator('.asiento')).toHaveCount(40)
})

test('bus de 1 piso: un solo piso con 40 asientos', async ({ page }) => {
  await irAAsientos(page, /Ica Line Express|Cruzero Plus|Confort(?! Suite)/)
  await expect(page.getByText('🚌 Bus de 1 piso')).toBeVisible()
  await expect(page.getByRole('region', { name: /^Bus de un piso: 40 asientos/ })).toBeVisible()
  await expect(page.getByRole('img', { name: /Escalera/ })).toHaveCount(0)
  await expect(page.locator('.asiento')).toHaveCount(40)
})

test('con 2 pasajeros pide elegir 2 asientos antes de continuar', async ({ page }) => {
  await irAAsientos(page, /Cruzero|Confort|Ica Line/, '2')
  const continuar = page.getByRole('button', { name: 'Continuar' })
  const libres = page.locator('.asiento:not(.ocupado):not([disabled])')
  await libres.nth(0).click()
  await expect(page.getByText('Elige 1 asiento más para continuar (viajan 2 pasajeros).')).toBeVisible()
  await expect(continuar).toBeDisabled()
  await libres.nth(1).click()
  await expect(page.getByText(/Asientos elegidos: 2 de 2/)).toBeVisible()
  await expect(continuar).toBeEnabled()
})
