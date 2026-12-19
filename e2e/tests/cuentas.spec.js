// Contacto del pasajero, cuentas de usuario y su gestión desde el panel de administrador.
import { test, expect } from '@playwright/test'
import { API, documentoUnico, ipUnica, credencialesAdmin } from './helpers.js'

const usuarioUnico = () => `cliente${Date.now().toString(36)}${Math.floor(Math.random() * 100)}`

// Fecha AAAA-MM-DD dentro de n meses (hora de Perú)
function fechaEnMeses(meses) {
  const f = new Date()
  f.setMonth(f.getMonth() + meses)
  return f.toLocaleDateString('en-CA', { timeZone: 'America/Lima' })
}

test('se puede reservar hasta 3 meses, no más', async ({ request }) => {
  const dentro = await request.get(`${API}/viajes`, { params: { origen: 'Lima', destino: 'Cusco', fecha: fechaEnMeses(2) } })
  expect(dentro.status()).toBe(200)
  expect((await dentro.json()).datos.length).toBeGreaterThan(0)

  const fuera = await request.get(`${API}/viajes`, { params: { origen: 'Lima', destino: 'Cusco', fecha: fechaEnMeses(4) } })
  expect(fuera.status()).toBe(400)
  expect((await fuera.json()).error).toContain('3 meses')
})

test('el buscador permite elegir fechas hasta 3 meses', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Elegir/ }).click()
  await expect(page.getByLabel('Fecha de viaje')).toHaveAttribute('max', fechaEnMeses(3))
})

test('reserva con correo de contacto y creación de cuenta; luego ve sus viajes', async ({ page }) => {
  const usuario = usuarioUnico()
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

  await page.getByLabel('Nombre ficticio').fill('Cuenta Prueba')
  await page.getByLabel(/documento ficticio/).fill(documentoUnico())

  // Sin contacto no deja seguir
  await page.getByRole('button', { name: /Ver resumen/ }).click()
  await expect(page.getByText(/El celular debe tener 9 dígitos/)).toBeVisible()

  // Se elige correo
  await page.getByRole('radio', { name: /Correo/ }).check()
  await page.getByLabel('Correo electrónico').fill('cuenta.prueba@gmail.com')

  // Crear cuenta: las contraseñas deben coincidir
  await page.getByLabel(/Crear una cuenta/).check()
  await page.getByLabel('Usuario', { exact: true }).fill(usuario)
  await page.getByLabel('Contraseña', { exact: true }).fill('Prueba1234')
  await page.getByLabel('Repite la contraseña').fill('Prueba9999')
  await page.getByRole('button', { name: /Ver resumen/ }).click()
  await expect(page.getByText('Las contraseñas no coinciden.')).toBeVisible()
  await page.getByLabel('Repite la contraseña').fill('Prueba1234')
  await page.getByRole('button', { name: /Ver resumen/ }).click()
  await expect(page.getByText(/Reserva simulada RES-\d+/)).toBeVisible()
  await expect(page.getByText(`Cuenta ${usuario} lista`)).toBeVisible()

  // Pasajero frecuente: inicia sesión y ve el viaje
  await page.getByRole('navigation', { name: 'Principal' }).getByRole('button', { name: 'Pasajero frecuente' }).click()
  const acceso = page.locator('form', { has: page.getByRole('heading', { name: 'Ya tengo cuenta' }) })
  await acceso.getByLabel('Usuario').fill(usuario)
  await acceso.getByLabel('Contraseña').fill('Prueba1234')
  await acceso.getByRole('button', { name: 'Iniciar sesión' }).click()
  await expect(page.getByRole('heading', { name: 'Hola, Cuenta Prueba' })).toBeVisible()
  const viajes = page.locator('.mis-viajes')
  await expect(viajes).toContainText('cuenta.prueba@gmail.com')
  await expect(viajes).toContainText('Lima → Cusco')
})

test('crear cuenta desde Pasajero frecuente con celular', async ({ page }) => {
  const usuario = usuarioUnico()
  await page.goto('/')
  await page.getByRole('navigation', { name: 'Principal' }).getByRole('button', { name: 'Pasajero frecuente' }).click()
  const registro = page.locator('form', { has: page.getByRole('heading', { name: 'Crear cuenta' }) })
  await registro.getByLabel('Nombre (ficticio)').fill('Celular Prueba')
  await registro.getByLabel(/documento ficticio/).fill(documentoUnico())
  await registro.getByLabel(/Número de celular/).fill('912345678')
  await registro.getByLabel('Usuario', { exact: true }).fill(usuario)
  await registro.getByLabel('Contraseña', { exact: true }).fill('Clave1234')
  await registro.getByLabel('Repite la contraseña').fill('Clave1234')
  await registro.getByRole('button', { name: 'Crear cuenta' }).click()
  await expect(page.getByRole('heading', { name: 'Hola, Celular Prueba' })).toBeVisible()
  await expect(page.locator('.mis-viajes')).toContainText('912345678')
  await expect(page.locator('.mis-viajes')).toContainText('Todavía no tienes viajes')
})

test('el administrador edita, bloquea y restablece la contraseña de un usuario', async ({ page, request }) => {
  // Cuenta creada por API
  const usuario = usuarioUnico()
  const alta = await request.post(`${API}/cuentas`, {
    data: { nombre: 'Gestion Prueba', documento: documentoUnico(), celular: '987111222', usuario, clave: 'Inicial123' },
  })
  expect(alta.status()).toBe(201)

  const { usuario: admin, clave } = credencialesAdmin()
  await page.goto('/')
  await page.getByRole('button', { name: 'Acceso administración' }).click()
  await page.getByLabel('Usuario').fill(admin)
  await page.getByLabel('Contraseña').fill(clave)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await page.getByRole('tab', { name: 'Usuarios' }).click()
  await page.getByLabel(/Buscar usuario/).fill(usuario)
  await page.getByRole('button', { name: 'Buscar', exact: true }).click()
  const fila = page.locator('.tabla-admin tbody tr', { hasText: usuario })
  await expect(fila).toContainText('987111222')

  // Editar nombre y correo
  await fila.getByRole('button', { name: 'Editar' }).click()
  await fila.getByLabel('Nombre').fill('Gestion Editada')
  await fila.getByLabel('Correo').fill('gestion@gmail.com')
  await fila.getByRole('button', { name: 'Guardar' }).click()
  await expect(fila).toContainText('Gestion Editada')
  await expect(fila).toContainText('gestion@gmail.com')

  // Bloquear: ya no puede entrar
  await fila.getByRole('button', { name: 'Bloquear' }).click()
  await expect(fila).toContainText('BLOQUEADO')
  const bloqueado = await request.post(`${API}/cuentas/login`, { data: { usuario, clave: 'Inicial123' } })
  expect(bloqueado.status()).toBe(403)
  await fila.getByRole('button', { name: 'Activar' }).click()
  await expect(fila).toContainText('ACTIVO')

  // Restablecer contraseña: la temporal sirve y la anterior no
  page.once('dialog', (d) => d.accept())
  await fila.getByRole('button', { name: 'Restablecer contraseña' }).click()
  const aviso = fila.getByRole('status')
  await expect(aviso).toContainText('Clave temporal')
  const temporal = (await aviso.textContent()).match(/: (\S+) \(anótala/)[1]
  expect((await request.post(`${API}/cuentas/login`, { data: { usuario, clave: 'Inicial123' } })).status()).toBe(401)
  expect((await request.post(`${API}/cuentas/login`, { data: { usuario, clave: temporal } })).status()).toBe(200)
})
