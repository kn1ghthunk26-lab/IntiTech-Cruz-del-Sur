import { Router } from 'express'
import health from './health.routes.js'
import ciudades from './ciudades.routes.js'
import viajes from './viajes.routes.js'
import reservas from './reservas.routes.js'

const router = Router()
router.use('/health', health)
router.use('/ciudades', ciudades)
router.use('/viajes', viajes)
router.use('/reservas', reservas)
// Próximos módulos: /noticias, /consultas, ... (Contacto y Pago siguen como maqueta)
export default router
