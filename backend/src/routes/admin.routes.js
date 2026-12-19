import { Router } from 'express'
import * as c from '../controllers/admin.controller.js'
import { soloAdmin } from '../middlewares/auth.js'
import { limitePorIp } from '../middlewares/limite.js'

const router = Router()
router.post('/login', limitePorIp({ max: 20, ventanaMs: 10 * 60_000, mensaje: 'Demasiados intentos de acceso. Espera unos minutos.' }), c.login)

// Todo lo demás exige sesión de administrador.
router.use(soloAdmin)
router.get('/sesion', c.sesion)
router.get('/resumen', c.resumen)
router.get('/reservas', c.reservas)
router.post('/reservas/cancelar', c.cancelarReservas)
router.post('/pagos/:id/:accion', c.accionPago) // accion: confirmar | rechazar | cancelar
router.get('/viajes', c.viajes)
router.get('/viajes/:id/asientos', c.asientosViaje)
router.post('/viajes/:id/asientos/:numero/vaciar', c.vaciarAsiento) // body: { devolucion }
router.post('/viajes/:id/asientos/:numero/cambiar-fecha', c.cambiarFecha) // body: { nuevoViajeId }
router.get('/reservas/ubicar', c.ubicarReserva) // ?codigo=RES-… o B001-…
router.post('/viajes/:id/:accion', c.accionViaje) // accion: salio | llego | demorado | programado
router.get('/solicitudes', c.solicitudes)
router.patch('/solicitudes/:id', c.actualizarSolicitud)
router.get('/fraude/intentos', c.intentos)
router.get('/rutas', c.rutas)
router.post('/rutas', c.crearRuta)
router.post('/rutas/:id/pausar', c.pausarRuta) // body: { motivo }
router.post('/rutas/:id/reanudar', c.reanudarRuta)
router.post('/rutas/:id/retirar', c.retirarRuta) // body: { motivo } (opcional)
router.get('/usuarios', c.usuarios)
router.patch('/usuarios/:id', c.editarUsuario)
router.post('/usuarios/:id/clave', c.restablecerClave) // genera una clave temporal
export default router
