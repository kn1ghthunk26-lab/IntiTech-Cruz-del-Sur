import { Router } from 'express'
import { crearReserva } from '../controllers/reservas.controller.js'

const router = Router()
router.post('/', crearReserva)
export default router
