import { Router } from 'express'
import * as c from '../controllers/cuentas.controller.js'
import { soloCliente } from '../middlewares/auth.js'
import { limitePorIp } from '../middlewares/limite.js'

// Cuentas de clientes (demo)
const router = Router()
router.post('/', limitePorIp({ max: 10, ventanaMs: 10 * 60_000, mensaje: 'Demasiadas cuentas creadas. Espera unos minutos.' }), c.registrar)
router.post('/login', limitePorIp({ max: 20, ventanaMs: 10 * 60_000, mensaje: 'Demasiados intentos de acceso. Espera unos minutos.' }), c.login)
router.get('/yo', soloCliente, c.yo)
export default router
