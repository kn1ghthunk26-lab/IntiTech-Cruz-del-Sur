// Validación de tarjetas de PRUEBA (no se procesa ningún pago).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { luhnValido, marcaDe } from '../src/microservicios/pagos/tarjeta.utils.js'
import { proveedorDe } from '../src/microservicios/pagos/proveedores.js'

test('Luhn acepta números de prueba conocidos y rechaza los alterados', () => {
  assert.equal(luhnValido('4242 4242 4242 4242'), true)
  assert.equal(luhnValido('5555555555554444'), true)
  assert.equal(luhnValido('4242424242424241'), false)
  assert.equal(luhnValido('1234'), false)
})

test('detecta la marca de la tarjeta', () => {
  assert.equal(marcaDe('4242424242424242'), 'VISA')
  assert.equal(marcaDe('5555555555554444'), 'MASTERCARD')
  assert.equal(marcaDe('378282246310005'), 'AMEX')
  assert.equal(marcaDe('36227206271667'), 'DINERS')
})

test('el proveedor de tarjeta rechaza el número completo o el CVV', () => {
  const t = proveedorDe('TARJETA')
  assert.throws(() => t.validar({ marca: 'VISA', ultimos4: '4242', mes: 12, anio: 2099, numero: '4242424242424242' }), /No envíes/)
  assert.throws(() => t.validar({ marca: 'VISA', ultimos4: '4242', mes: 12, anio: 2099, cvv: '123' }), /No envíes/)
  assert.deepEqual(t.validar({ marca: 'VISA', ultimos4: '4242', mes: 12, anio: 2099 }), { marca: 'VISA', ultimos4: '4242' })
})

test('el proveedor de tarjeta rechaza tarjetas vencidas', () => {
  assert.throws(() => proveedorDe('TARJETA').validar({ marca: 'VISA', ultimos4: '4242', mes: 1, anio: 2020 }), /vencida/)
})

test('solo el efectivo se emite como PAGADO; el resto queda PENDIENTE', () => {
  assert.equal(proveedorDe('EFECTIVO').procesar().estado, 'PAGADO')
  for (const m of ['TARJETA', 'YAPE', 'PLIN', 'TRANSFERENCIA']) {
    assert.equal(proveedorDe(m).procesar().estado, 'PENDIENTE')
  }
  assert.match(proveedorDe('TARJETA').procesar().referencia, /^pi_sim_[0-9a-f]{16}$/)
  assert.match(proveedorDe('EFECTIVO').procesar().referencia, /^CIP-\d{9}$/)
})

test('método de pago desconocido da error 400', () => {
  assert.throws(() => proveedorDe('BITCOIN'), (e) => e.status === 400)
})
