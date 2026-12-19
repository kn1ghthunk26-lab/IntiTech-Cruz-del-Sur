import { Router } from 'express'
import health from './health.routes.js'
import ciudades from './ciudades.routes.js'
import viajes from './viajes.routes.js'
import reservas from './reservas.routes.js'
import pagos from './pagos.routes.js'
import solicitudes from './solicitudes.routes.js'
import admin from './admin.routes.js'
import cuentas from './cuentas.routes.js'

const router = Router()
router.use('/health', health)
router.use('/ciudades', ciudades)
router.use('/viajes', viajes)
router.use('/reservas', reservas)
router.use('/pagos', pagos) // pagos SIMULADOS (no se procesa dinero real)
router.use('/solicitudes', solicitudes)
router.use('/admin', admin)
router.use('/cuentas', cuentas) // cuentas de clientes (demo)
export default router
