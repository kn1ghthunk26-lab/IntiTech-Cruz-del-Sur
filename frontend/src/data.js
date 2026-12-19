// Datos de demostración tomados del prototipo de Figma.
// Más adelante estos datos vendrán de la API (backend) y de PostgreSQL.

export const SERVICIOS = [
  { nombre: 'Cruzero Suite', salida: '20:00', tarifa: 180 },
  { nombre: 'Cruzero Evolution', salida: '21:00', tarifa: 140 },
  { nombre: 'Cruzero Plus', salida: '19:30', tarifa: 100 },
  { nombre: 'Confort Suite', salida: '22:00', tarifa: 200 },
  { nombre: 'Ica Line Express', salida: '08:00', tarifa: 60 },
]

// Orden en que aparecen las etiquetas verdes en la página de inicio
export const SERVICIOS_INICIO = [
  'Confort Suite',
  'Ica Line Express',
  'Cruzero Suite',
  'Cruzero Plus',
  'Cruzero Evolution',
]

export const REGIONES = [
  {
    nombre: 'Costa Norte',
    ciudades: [
      { nombre: 'Trujillo', tel: '(044)' },
      { nombre: 'Chiclayo', tel: '(074)' },
      { nombre: 'Piura', tel: '(073)' },
      { nombre: 'Chimbote', tel: '(043)' },
      { nombre: 'Chepén', tel: '(044)' },
      { nombre: 'Pacasmayo', tel: '(044)' },
    ],
  },
  {
    nombre: 'Centro y Selva Central',
    ciudades: [
      { nombre: 'Huancayo', tel: '(064)' },
      { nombre: 'Jauja', tel: '(064)' },
      { nombre: 'Huaraz', tel: '(043)' },
      { nombre: 'Pasco', tel: '(063)' },
      { nombre: 'Oxapampa', tel: '(063)' },
      { nombre: 'La Merced', tel: '(064)' },
    ],
  },
  {
    nombre: 'Costa Sur',
    ciudades: [
      { nombre: 'Ica', tel: '(056)' },
      { nombre: 'Paracas', tel: '(056)' },
      { nombre: 'Nasca', tel: '(056)' },
      { nombre: 'Marcona', tel: '(056)' },
      { nombre: 'Chala', tel: '(054)' },
      { nombre: 'Camaná', tel: '(054)' },
    ],
  },
  {
    nombre: 'Sierra Sur',
    ciudades: [
      { nombre: 'Arequipa', tel: '(054)' },
      { nombre: 'Cusco', tel: '(084)' },
      { nombre: 'Puno', tel: '(051)' },
      { nombre: 'Juliaca', tel: '(051)' },
      { nombre: 'Ayacucho', tel: '(066)' },
      { nombre: 'Abancay', tel: '(083)' },
    ],
  },
]

// Lista plana de destinos en el orden de las regiones (24 ciudades)
export const DESTINOS = REGIONES.flatMap((r) => r.ciudades.map((c) => c.nombre))

// Orígenes y destinos del buscador (Lima + todas las ciudades)
export const CIUDADES = ['Lima', ...DESTINOS]

// Destinos destacados de la página de inicio
export const DESTACADOS = ['Arequipa', 'Cusco', 'Piura']

// Asientos ocupados en la simulación (bus de 40 asientos)
export const TOTAL_ASIENTOS = 40
export const OCUPADOS = [3, 4, 5, 6, 9, 10, 15, 17, 22, 23, 26, 30, 33]

export const NOTICIAS_INICIALES = [{ id: 1, titulo: 'Artículo de muestra 1' }]

export const PASOS = [
  '1. Búsqueda',
  '2. Resultados',
  '3. Servicio',
  '4. Asientos',
  '5. Pasajero y resumen',
  '6. Pago (simulado)',
  '7. Boleta',
]

// "¿Por qué escogernos?" — [cifra grande, texto pequeño]
// Cifras referenciales: validar con la empresa antes de presentarlas como oficiales.
export const ESTADISTICAS = [
  ['100% Peruana', 'Empresa de capital nacional'],
  ['66 años', 'De trayectoria en el transporte de pasajeros'],
  ['24 destinos', 'Ciudades del país en esta maqueta'],
  ['5 servicios', 'Desde económico hasta suite'],
  ['40 asientos', 'Mapa de selección en la simulación'],
  ['Atención', 'Canales de referencia para consultas'],
]

// Preguntas frecuentes — [pregunta, respuesta]
// Respuestas de demostración; no son condiciones oficiales de la empresa.
export const FAQ = [
  [
    '¿Esta página vende pasajes reales?',
    'No. Es un prototipo académico: guarda reservas de prueba y simula pagos, pero no cobra dinero real.',
  ],
  [
    '¿Cómo simulo un viaje?',
    'Elige origen, destino y fecha en el buscador del inicio, o pulsa "Simular viaje" en cualquier destino. Luego sigue los pasos hasta la boleta.',
  ],
  [
    '¿Las tarifas y horarios son reales?',
    'Son datos referenciales de demostración. Las tarifas y la disponibilidad reales dependen de la fecha y de la oferta vigente.',
  ],
  [
    '¿Puedo elegir mi asiento?',
    'Sí, en la simulación puedes escoger asientos libres en un bus de 40 plazas. Los ocupados aparecen bloqueados.',
  ],
  [
    '¿Cómo funciona el pago?',
    'Puedes elegir tarjeta, Yape, Plin, transferencia o pago en efectivo. Todo es simulado: no se cobra nada. Con efectivo la boleta sale como pagada; con los demás métodos queda pendiente hasta que un administrador la confirme.',
  ],
]

// Carrusel de inicio (imágenes en public/assets/banners)
export const BANNERS = [
  { src: '/assets/banners/banner-1.jpg', alt: 'Nueva ruta Arequipa – Marcona' },
  { src: '/assets/banners/banner-2.jpg', alt: 'Compra hoy y viaja en 3 cuotas' },
  { src: '/assets/banners/banner-3.jpg', alt: 'Bus Hotel: un descanso seguro y pleno' },
  { src: '/assets/banners/banner-4.jpg', alt: 'Ruta mágica del Sur: Ica, Arequipa, Cusco y Puno' },
  { src: '/assets/banners/banner-5.jpg', alt: 'Nueva experiencia Confort Suite' },
  { src: '/assets/banners/banner-6.jpg', alt: 'Bus Tracker: sigue tu bus en tiempo real' },
  { src: '/assets/banners/banner-7.jpg', alt: 'Nueva ruta Huacho al norte' },
]

// Flota: imagen y prestaciones según las capturas de referencia.
// fondo: 'claro' u 'oscuro' (color de fondo de la foto del bus).
export const NOTA_FLOTA =
  'Bus con sistema de purificador de aire ECO3 que elimina virus y bacterias en más de un 95% durante todo el viaje. (*) Servicio de cortesía, no forma parte del servicio contratado.'

export const FLOTA = [
  {
    nombre: 'Confort Suite',
    img: '/assets/buses/confort-suite.jpg',
    fondo: 'claro',
    resumen: 'Bus de 2 pisos · asientos reclinables 160° (1er piso) y 180° (2do piso)',
    items: [
      ['luz', 'Luz individual para lectura'],
      ['asiento', 'Asientos reclinables 160° en el 1er piso'],
      ['asiento', 'Asientos reclinables 180° en el 2do piso'],
      ['pantalla', 'Pantallas táctil individual y/o streaming (*)'],
      ['piso2', 'Bus de 2 pisos'],
      ['luces', 'Luces relajantes'],
      ['wc', 'Servicios higiénicos en ambos pisos'],
      ['gps', 'Monitoreo satelital GPS'],
      ['tripulante', 'Tripulante remoto'],
      ['clima', 'Bus climatizado'],
      ['wifi', 'Wi-Fi (*)'],
      ['cinturon', 'Cinturones de seguridad'],
    ],
    notas: [NOTA_FLOTA],
  },
  {
    nombre: 'Cruzero Suite',
    img: '/assets/buses/cruzero-suite.jpg',
    fondo: 'oscuro',
    resumen: 'Bus de 2 pisos · asientos reclinables 160°',
    items: [
      ['luz', 'Luz individual para lectura'],
      ['asiento', 'Asientos reclinables 160°'],
      ['cinturon', 'Cinturones de seguridad'],
      ['pantalla', 'Pantallas táctil individual y/o streaming (*)'],
      ['clima', 'Bus climatizado'],
      ['piso2', 'Bus de 2 pisos'],
      ['wc', 'Servicio higiénico'],
      ['gps', 'Monitoreo satelital GPS'],
      ['wifi', 'Wi-Fi (*)'],
      ['tripulante', 'Tripulante remoto'],
    ],
    notas: ['(*) Servicio de cortesía, no forma parte del servicio contratado.'],
  },
  {
    nombre: 'Cruzero Evolution',
    img: '/assets/buses/cruzero-evolution.jpg',
    fondo: 'oscuro',
    resumen: 'Bus de 2 pisos · asientos reclinables 160°/140°',
    items: [
      ['luz', 'Luz individual para lectura'],
      ['asiento', 'Asientos reclinables 160°/140°'],
      ['cinturon', 'Cinturones de seguridad'],
      ['pantalla', 'Pantallas táctil individual y/o streaming (*)'],
      ['piso2', 'Bus de 2 pisos'],
      ['luces', 'Luces relajantes'],
      ['wc', 'Servicio higiénico'],
      ['gps', 'Monitoreo satelital GPS'],
      ['tripulante', 'Tripulante remoto'],
      ['clima', 'Bus climatizado'],
      ['wifi', 'Wi-Fi (*)'],
    ],
    notas: [NOTA_FLOTA],
  },
  {
    nombre: 'Ica Line Express',
    img: '/assets/buses/ica-line-express.jpg',
    fondo: 'oscuro',
    resumen: 'Bus de 1 piso · asientos reclinables 140°',
    items: [
      ['luz', 'Luz individual para lectura'],
      ['asiento', 'Asientos reclinables 140°'],
      ['cinturon', 'Cinturones de seguridad'],
      ['pantalla', 'Pantallas táctil individual y/o streaming (*)'],
      ['clima', 'Bus climatizado'],
      ['piso1', 'Bus de 1 piso'],
      ['wc', 'Servicio higiénico'],
      ['gps', 'Monitoreo satelital GPS'],
      ['tripulante', 'Tripulante remoto'],
      ['wifi', 'Wi-Fi (*)'],
    ],
    notas: [NOTA_FLOTA],
  },
  {
    nombre: 'Confort',
    img: '/assets/buses/confort.jpg',
    fondo: 'oscuro',
    resumen: 'Bus de 1 piso · asientos reclinables 180° · salón VIP en terminal Javier Prado',
    items: [
      ['luz', 'Luz individual para lectura'],
      ['asiento', 'Asientos reclinables 180°'],
      ['cinturon', 'Cinturones de seguridad'],
      ['pantalla', 'Pantallas 15" (*)'],
      ['piso1', 'Bus de 1 piso'],
      ['luces', 'Luces relajantes'],
      ['wc', 'Servicio higiénico'],
      ['gps', 'Monitoreo satelital GPS'],
      ['wifi', 'Wi-Fi (*)'],
      ['tripulante', 'Tripulante remoto'],
    ],
    notas: ['Acceso a salón VIP en terminal de Javier Prado.', NOTA_FLOTA],
  },
  {
    nombre: 'Cruzero Plus',
    img: '/assets/buses/cruzero-plus.jpg',
    fondo: 'oscuro',
    ilustrativa: true, // imagen editada a partir de otro bus: no es una foto real de este servicio
    resumen: 'Prestaciones pendientes de validación',
    items: [],
    notas: [],
  },
]
