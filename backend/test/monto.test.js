// Pruebas unitarias del cálculo de monto (pagos de prueba, sin dinero real).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { aCentimos, calcularMontoCentimos, formatearSoles } from '../src/microservicios/pagos/monto.js'

test('convierte soles a céntimos sin errores de redondeo', () => {
  assert.equal(aCentimos(180), 18000)
  assert.equal(aCentimos('99.90'), 9990)
  assert.equal(aCentimos(0.1 + 0.2), 30)
  assert.equal(aCentimos(19.995), 2000)
})

test('el monto total es precio base x cantidad de asientos', () => {
  assert.equal(calcularMontoCentimos(180, 1), 18000)
  assert.equal(calcularMontoCentimos(60, 4), 24000)
  assert.equal(calcularMontoCentimos('140.50', 3), 42150)
})

test('rechaza cantidades de asientos fuera de 1 a 4', () => {
  for (const n of [0, 5, -1, 1.5, NaN, '2']) {
    assert.throws(() => calcularMontoCentimos(100, n), /entre 1 y 4/)
  }
})

test('rechaza precios no válidos', () => {
  for (const p of [-1, NaN, Infinity, 'abc', null, undefined]) {
    assert.throws(() => aCentimos(p), /Precio no válido/)
  }
})

test('formatea céntimos como soles', () => {
  assert.equal(formatearSoles(18000), '180.00')
  assert.equal(formatearSoles(9990), '99.90')
  assert.equal(formatearSoles(5), '0.05')
  assert.throws(() => formatearSoles(1.5))
})
