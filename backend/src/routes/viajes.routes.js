import { Router } from 'express'
import { obtenerViajes, obtenerAsientos } from '../controllers/viajes.controller.js'

const router = Router()
router.get('/', obtenerViajes)
router.get('/:id/asientos', obtenerAsientos)
export default router
