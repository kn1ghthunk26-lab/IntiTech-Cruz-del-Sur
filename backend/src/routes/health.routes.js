import { Router } from 'express'
import { estadoApi, estadoBaseDatos } from '../controllers/health.controller.js'

const router = Router()
router.get('/', estadoApi)
router.get('/db', estadoBaseDatos)
export default router
