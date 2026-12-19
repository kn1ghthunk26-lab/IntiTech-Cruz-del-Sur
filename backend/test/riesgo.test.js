// Pruebas unitarias de la detección de fraude (demostración).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { evaluarRiesgo, UMBRAL_ALTO } from '../src/microservicios/fraude/riesgo.js'

test('una compra normal desde Perú tiene riesgo BAJO', () => {
  const r = evaluarRiesgo({ intentosIp10min: 0, intentosUltimoMinuto: 0, pais: 'PE', montoCentimos: 18000 })
  assert.deepEqual([r.score, r.nivel, r.requiereRevision], [0, 'BAJO', false])
  assert.equal(r.motivos.length, 0)
})

test('sin datos usa valores seguros por defecto', () => {
  assert.equal(evaluarRiesgo().nivel, 'BAJO')
})

test('límite de IP: más de 3 intentos suma 20; más de 5 suma 40', () => {
  assert.equal(evaluarRiesgo({ intentosIp10min: 3 }).score, 0)
  assert.equal(evaluarRiesgo({ intentosIp10min: 4 }).score, 20)
  assert.equal(evaluarRiesgo({ intentosIp10min: 5 }).score, 20)
  assert.equal(evaluarRiesgo({ intentosIp10min: 6 }).score, 40)
})

test('intentos rápidos: 2 o más en el último minuto suman 30', () => {
  assert.equal(evaluarRiesgo({ intentosUltimoMinuto: 1 }).score, 0)
  assert.equal(evaluarRiesgo({ intentosUltimoMinuto: 2 }).score, 30)
})

test('país extranjero suma 15 y país sospechoso suma 45', () => {
  assert.equal(evaluarRiesgo({ pais: 'CL' }).score, 15)
  assert.equal(evaluarRiesgo({ pais: 'kp' }).score, 45)
  assert.match(evaluarRiesgo({ pais: 'XX' }).motivos[0], /sospechoso/)
})

test('monto alto (más de S/ 800) suma 10', () => {
  assert.equal(evaluarRiesgo({ montoCentimos: 80000 }).score, 0)
  assert.equal(evaluarRiesgo({ montoCentimos: 80001 }).score, 10)
})

test('caso límite: exactamente el umbral ALTO requiere revisión manual', () => {
  // 40 (IP) + 30 (rápidos) = 70
  const r = evaluarRiesgo({ intentosIp10min: 6, intentosUltimoMinuto: 2 })
  assert.equal(r.score, UMBRAL_ALTO)
  assert.equal(r.nivel, 'ALTO')
  assert.equal(r.requiereRevision, true)
})

test('caso límite: 69 puntos o menos no pasa a revisión', () => {
  // 20 (IP) + 45 (país sospechoso) = 65 -> MEDIO
  const r = evaluarRiesgo({ intentosIp10min: 4, pais: 'XX' })
  assert.equal(r.nivel, 'MEDIO')
  assert.equal(r.requiereRevision, false)
})

test('la puntuación nunca supera 100', () => {
  const r = evaluarRiesgo({ intentosIp10min: 50, intentosUltimoMinuto: 50, pais: 'KP', montoCentimos: 10_000_000 })
  assert.equal(r.score, 100)
  assert.equal(r.motivos.length, 4)
})
