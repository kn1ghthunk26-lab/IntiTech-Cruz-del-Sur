// Textos para mostrar códigos de la API.
const NOMBRE_METODO = {
  TARJETA: 'Tarjeta',
  YAPE: 'Yape',
  PLIN: 'Plin',
  TRANSFERENCIA: 'Transferencia bancaria',
  EFECTIVO: 'Pago en efectivo',
}

export const nombreMetodo = (m) => NOMBRE_METODO[m] || m
