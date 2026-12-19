// Panel de administrador: rutas. Agregar (con ciudad nueva), pausar con motivo,
// reanudar, quitar (y no poder quitar si hay reservas) y restaurar.
import { test, expect } from '@playwright/test'
import { API, fechaEn, documentoUnico, loginAdmin, credencialesAdmin } from './helpers.js'

const CAPTURAS = process.env.CAPTURAS // carpeta opcional para guardar capturas de pantalla
const letras = (n) => Array.from({ length: n }, () => String.fromCharCode(97 + Math.floor(Math.random() * 26))).join('')
const ciudadUnica = () => {
  const l = letras(6)
  return `Villa ${l[0].toUpperCase()}${l.slice(1)}`
}

async function entrarARutas(page) {
  const { usuario, clave } = credencialesAdmin()
  await page.goto('/')
  await page.getByRole('button', { name: 'Acceso administración' }).click()
  // Si la sesión del administrador sigue abierta, no se vuelve a pedir la contraseña
  const pestana = page.getByRole('tab', { name: 'Rutas' })
  await expect(pestana.or(page.getByLabel('Usuario'))).toBeVisible()
  if (!(await pestana.isVisible())) {
    await page.getByLabel('Usuario').fill(usuario)
    await page.getByLabel('Contraseña').fill(clave)
    await page.getByRole('button', { name: 'Entrar' }).click()
  }
  await pestana.click()
}

async function filaDeRuta(page, origen, destino, estado = '') {
  await page.getByLabel('Buscar ciudad').fill(destino === 'Lima' ? origen : destino)
  await page.locator('.filtros-admin').getByLabel('Estado').selectOption(estado)
  await page.getByRole('button', { name: 'Ver', exact: true }).click()
  return page.locator('.tabla-rutas tbody tr', { hasText: `${origen} → ${destino}` })
}

async function crearRutaPorApi(request, token, destino) {
  const r = await request.post(`${API}/admin/rutas`, {
    headers: { Authorization: `Bearer ${token}` },
    data: { origen: 'Lima', destino, departamentoDestino: 'Áncash', duracionHoras: 8, frecuencia: 'BAJA', regreso: false },
  })
  expect(r.status()).toBe(201)
  return (await r.json()).datos.rutas[0]
}

test('agregar una ruta con una ciudad nueva: se vende con su frecuencia y duración', async ({ page, request }) => {
  const ciudad = ciudadUnica()
  await entrarARutas(page)
  await page.getByRole('button', { name: '+ Agregar ruta' }).click()
  const form = page.locator('form.nueva-ruta')
  await form.getByLabel('Origen').fill('Lima')
  await form.getByLabel('Destino').fill(ciudad)
  // Ciudad nueva: pide el departamento
  await form.getByLabel(/Departamento de/).fill('Áncash')
  await form.getByLabel(/Duración/).fill('8')
  await form.getByLabel(/Distancia/).fill('410')
  await form.getByLabel('Frecuencia').selectOption('BAJA')
  if (CAPTURAS) await form.screenshot({ path: `${CAPTURAS}/3-nueva-ruta.png` })
  await form.getByRole('button', { name: 'Guardar ruta' }).click()
  await expect(page.getByRole('status')).toContainText(`Ruta Lima → ${ciudad} y ${ciudad} → Lima agregada`)
  await expect(page.getByRole('status')).toContainText(`Ciudad nueva: ${ciudad}`)

  // Se vende: 3 salidas por día y llegada 8 horas después
  const r = await (await request.get(`${API}/viajes`, { params: { origen: 'Lima', destino: ciudad, fecha: fechaEn(1) } })).json()
  expect(r.datos).toHaveLength(3)
  const horas = (Date.parse(r.datos[0].llegada.replace(' ', 'T')) - Date.parse(r.datos[0].salida.replace(' ', 'T'))) / 36e5
  expect(horas).toBe(8)
  // Y aparece en la lista de ciudades del buscador
  const ciudades = await (await request.get(`${API}/ciudades`)).json()
  expect(ciudades.datos.map((c) => c.nombre)).toContain(ciudad)
})

test('pausar una ruta con motivo: el cliente ve el motivo al buscar; luego se reanuda', async ({ page, request }) => {
  const ciudad = ciudadUnica()
  await crearRutaPorApi(request, await loginAdmin(request), ciudad)
  await entrarARutas(page)
  const fila = await filaDeRuta(page, 'Lima', ciudad)
  await fila.getByRole('button', { name: 'Pausar' }).click()
  // Sin motivo no se puede
  await fila.getByRole('button', { name: 'Confirmar pausa' }).click()
  await expect(fila.getByText(/Indica el motivo/)).toBeVisible()
  await fila.getByLabel('¿Por qué se pausa?').fill('Carretera bloqueada por huaico')
  await fila.getByRole('button', { name: 'Confirmar pausa' }).click()
  await expect(page.getByRole('status')).toContainText('pausada')
  const pausada = page.locator('.tabla-rutas tbody tr', { hasText: `Lima → ${ciudad}` })
  await expect(pausada).toContainText('Pausada')
  await expect(pausada).toContainText('Motivo: Carretera bloqueada por huaico')
  if (CAPTURAS) await page.locator('.tabla-rutas').screenshot({ path: `${CAPTURAS}/4-ruta-pausada.png` })

  // El cliente busca esa ruta y ve el motivo
  await page.goto('/')
  const destino = page.getByRole('combobox', { name: 'Destino' })
  await destino.fill(ciudad)
  await page.getByRole('option', { name: ciudad }).click()
  await page.getByRole('button', { name: 'Mañana' }).click()
  await page.getByRole('button', { name: /Buscar/ }).click()
  await expect(page.getByText(`La ruta Lima → ${ciudad} está pausada temporalmente: Carretera bloqueada por huaico`)).toBeVisible()
  if (CAPTURAS) await page.screenshot({ path: `${CAPTURAS}/5-busqueda-pausada.png` })

  // Reanudar: vuelve a venderse
  await entrarARutas(page)
  const otra = await filaDeRuta(page, 'Lima', ciudad)
  await otra.getByRole('button', { name: 'Reanudar' }).click()
  await expect(page.getByRole('status')).toContainText('reanudada')
  const r = await request.get(`${API}/viajes`, { params: { origen: 'Lima', destino: ciudad, fecha: fechaEn(1) } })
  expect(r.status()).toBe(200)
})

test('quitar una ruta: no se puede con reservas futuras; después se quita y se restaura', async ({ page, request }) => {
  const ciudad = ciudadUnica()
  const token = await loginAdmin(request)
  await crearRutaPorApi(request, token, ciudad)
  // Un cliente reserva en esa ruta
  const viajes = await (await request.get(`${API}/viajes`, { params: { origen: 'Lima', destino: ciudad, fecha: fechaEn(2) } })).json()
  const viaje = viajes.datos[0]
  const asientos = await (await request.get(`${API}/viajes/${viaje.id}/asientos`)).json()
  const libre = asientos.datos.asientos.find((a) => !a.ocupado).numero
  const reserva = await request.post(`${API}/reservas`, {
    data: { viajeId: viaje.id, asientos: [libre], pasajero: { nombre: 'Ruta Prueba', documento: documentoUnico(), celular: '987654321' } },
  })
  expect(reserva.status()).toBe(201)

  await entrarARutas(page)
  let fila = await filaDeRuta(page, 'Lima', ciudad)
  await expect(fila).toContainText('1 asiento(s)')
  await fila.getByRole('button', { name: 'Quitar', exact: true }).click()
  await fila.getByRole('button', { name: 'Confirmar: quitar ruta' }).click()
  await expect(fila.getByText(/No se puede quitar: hay 1 asiento/)).toBeVisible()

  // Devolución de esa reserva (desde el panel, por API) y ahora sí se quita
  const dev = await request.post(`${API}/admin/viajes/${viaje.id}/asientos/${libre}/vaciar`, {
    headers: { Authorization: `Bearer ${token}` }, data: { devolucion: true },
  })
  expect(dev.status()).toBe(200)
  fila = await filaDeRuta(page, 'Lima', ciudad)
  await fila.getByRole('button', { name: 'Quitar', exact: true }).click()
  await fila.getByLabel('Motivo (opcional)').fill('Ruta sin demanda')
  await fila.getByRole('button', { name: 'Confirmar: quitar ruta' }).click()
  await expect(page.getByRole('status')).toContainText('quitada')
  await expect(page.locator('.tabla-rutas tbody tr', { hasText: `Lima → ${ciudad}` })).toHaveCount(0)

  const buscar = await request.get(`${API}/viajes`, { params: { origen: 'Lima', destino: ciudad, fecha: fechaEn(2) } })
  expect((await buscar.json()).error).toContain('ya no está disponible')

  // En «Quitadas» se ve y se puede restaurar
  fila = await filaDeRuta(page, 'Lima', ciudad, 'RETIRADA')
  await expect(fila).toContainText('Motivo: Ruta sin demanda')
  await fila.getByRole('button', { name: 'Restaurar' }).click()
  await expect(page.getByRole('status')).toContainText('restaurada')
  const otra = await request.get(`${API}/viajes`, { params: { origen: 'Lima', destino: ciudad, fecha: fechaEn(2) } })
  expect((await otra.json()).datos.length).toBe(3)
})
