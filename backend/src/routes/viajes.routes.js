import { Router, json } from 'express'
import { obtenerViajes, obtenerAsientos } from '../controllers/viajes.controller.js'
import { crearReserva } from '../controllers/reservas.controller.js'

const router = Router()
router.get('/', obtenerViajes)
router.get('/:id/asientos', obtenerAsientos)
router.post('/:id/reservas', json({ limit: '10kb' }), crearReserva)
export default router