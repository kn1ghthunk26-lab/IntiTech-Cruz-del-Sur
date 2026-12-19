import { Router } from 'express'
import { metodosPago, crearPago, verComprobante } from '../controllers/pagos.controller.js'
import { limitePorIp } from '../middlewares/limite.js'

const router = Router()
router.get('/metodos', metodosPago)
// Límite técnico amplio; la detección de fraude (puntuación) se aplica dentro del servicio.
router.post('/', limitePorIp({ max: 30, ventanaMs: 60_000, mensaje: 'Demasiados intentos de pago. Espera un minuto.' }), crearPago)
router.get('/comprobante/:codigo', verComprobante)
export default router
