import * as cuentas from '../services/cuentas.service.js'
import { validarRegistro, validarLogin } from '../validators/cuentas.validator.js'

export async function registrar(req, res) {
  const datos = await cuentas.registrar(validarRegistro(req.body))
  res.status(201).json({ ok: true, datos })
}

export async function login(req, res) {
  res.json({ ok: true, datos: await cuentas.iniciarSesion(validarLogin(req.body)) })
}

export async function yo(req, res) {
  res.json({ ok: true, datos: await cuentas.miCuenta(req.cliente.id) })
}
