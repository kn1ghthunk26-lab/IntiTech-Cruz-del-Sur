import { Router } from 'express'
import { registrarSolicitud } from '../controllers/solicitudes.controller.js'
import { limitePorIp } from '../middlewares/limite.js'

const router = Router()
router.post('/', limitePorIp({ max: 10, ventanaMs: 10 * 60_000, mensaje: 'Demasiadas solicitudes. Intenta más tarde.' }), registrarSolicitud)
export default router
