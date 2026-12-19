// "Microservicios" de pago SIMULADOS. Cada proveedor tiene la misma interfaz:
//   validar(datos)  -> detalle limpio (solo datos NO sensibles) o lanza Error con .status = 400
//   procesar()      -> { referencia, estado, instrucciones }
// NINGUNO se conecta a internet ni cobra dinero real. El de tarjeta imita la forma de
// trabajar de Stripe (PaymentIntent "pi_..."), pero no usa la librería ni la API de Stripe.
import { randomInt, randomBytes } from 'node:crypto'
import { MARCAS } from './tarjeta.utils.js'

function error400(mensaje) {
  const e = new Error(mensaje)
  e.status = 400
  return e
}

const digitos = (n) => Array.from({ length: n }, () => randomInt(10)).join('')
const operacionOpcional = (valor) => {
  const op = String(valor ?? '').trim()
  if (op && !/^\d{6,12}$/.test(op)) throw error400('El número de operación (ficticio) debe tener entre 6 y 12 dígitos.')
  return op || null
}

const tarjeta = {
  metodo: 'TARJETA',
  proveedor: 'stripe-simulado',
  validar(d = {}) {
    const marca = String(d.marca ?? '').toUpperCase()
    const ultimos4 = String(d.ultimos4 ?? '')
    if (!MARCAS.includes(marca)) throw error400('Marca de tarjeta no válida.')
    if (!/^\d{4}$/.test(ultimos4)) throw error400('Faltan los 4 últimos dígitos de la tarjeta.')
    // Si el navegador mandara el número completo, se rechaza: no debe viajar al servidor.
    if (d.numero || d.cvv || d.cvc) throw error400('No envíes el número completo ni el CVV: la demo solo usa los 4 últimos dígitos.')
    const mes = Number(d.mes)
    const anio = Number(d.anio)
    if (!Number.isInteger(mes) || mes < 1 || mes > 12 || !Number.isInteger(anio)) throw error400('Fecha de vencimiento no válida.')
    const ahora = new Date()
    const anioCompleto = anio < 100 ? 2000 + anio : anio
    if (anioCompleto < ahora.getFullYear() || (anioCompleto === ahora.getFullYear() && mes < ahora.getMonth() + 1))
      throw error400('La tarjeta (de prueba) está vencida.')
    return { marca, ultimos4 }
  },
  procesar() {
    return {
      referencia: `pi_sim_${randomBytes(8).toString('hex')}`,
      estado: 'PENDIENTE',
      instrucciones: 'Autorización simulada: no se cobró nada. Un administrador confirma el pago de prueba.',
    }
  },
}

function billetera(metodo, nombre) {
  return {
    metodo,
    proveedor: `${nombre.toLowerCase()}-simulado`,
    validar(d = {}) {
      return { numeroOperacion: operacionOpcional(d.numeroOperacion) }
    },
    procesar() {
      return {
        referencia: `${metodo}-${digitos(8)}`,
        estado: 'PENDIENTE',
        instrucciones: `QR de ${nombre} de demostración: no recibe dinero. El administrador confirma el pago de prueba.`,
      }
    },
  }
}

const transferencia = {
  metodo: 'TRANSFERENCIA',
  proveedor: 'transferencia-simulada',
  validar(d = {}) {
    const banco = String(d.banco ?? '').trim()
    if (!['BCP', 'BBVA', 'INTERBANK', 'SCOTIABANK', 'OTRO'].includes(banco)) throw error400('Elige un banco de la lista.')
    return { banco, numeroOperacion: operacionOpcional(d.numeroOperacion) }
  },
  procesar() {
    return {
      referencia: `TRF-${digitos(10)}`,
      estado: 'PENDIENTE',
      instrucciones: 'Cuenta bancaria ficticia: no transfieras dinero real. El administrador confirma el pago de prueba.',
    }
  },
}

// Pago en efectivo (tipo código CIP). Por pedido del proyecto, la boleta se emite como PAGADA.
const efectivo = {
  metodo: 'EFECTIVO',
  proveedor: 'efectivo-simulado',
  validar() {
    return {}
  },
  procesar() {
    return {
      referencia: `CIP-${digitos(9)}`,
      estado: 'PAGADO',
      instrucciones: 'Pago en efectivo de prueba registrado como pagado. No se recibió dinero real.',
    }
  },
}

export const PROVEEDORES = {
  TARJETA: tarjeta,
  YAPE: billetera('YAPE', 'Yape'),
  PLIN: billetera('PLIN', 'Plin'),
  TRANSFERENCIA: transferencia,
  EFECTIVO: efectivo,
}

export const METODOS = Object.keys(PROVEEDORES)

export function proveedorDe(metodo) {
  const p = PROVEEDORES[String(metodo ?? '').toUpperCase()]
  if (!p) throw error400('Método de pago no válido.')
  return p
}
