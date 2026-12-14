import { Router } from 'express'
import { obtenerCiudades } from '../controllers/ciudades.controller.js'

const router = Router()
router.get('/', obtenerCiudades)
export default router
