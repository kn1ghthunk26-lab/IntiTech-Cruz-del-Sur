import { useState } from 'react'

// Escena ilustrada según la ciudad (si no hay foto propia).
const ESCENAS = {
  Arequipa: 'volcan',
  Cusco: 'andes',
  Piura: 'desierto',
  Ica: 'dunas',
  Paracas: 'costa',
  Trujillo: 'costa',
  Chiclayo: 'desierto',
  Nasca: 'dunas',
  Huaraz: 'andes',
  Puno: 'andes',
  Juliaca: 'andes',
  Huancayo: 'andes',
  Ayacucho: 'andes',
}

const CIELOS = {
  volcan: ['#1b2540', '#e0601c'],
  andes: ['#16213a', '#f0b429'],
  desierto: ['#2a1b2e', '#e0601c'],
  dunas: ['#1d2236', '#f08a3c'],
  costa: ['#10243a', '#e0735c'],
}

function Escena({ tipo }) {
  const [alto, bajo] = CIELOS[tipo]
  const id = 'cielo-' + tipo
  return (
    <svg viewBox="0 0 320 160" preserveAspectRatio="xMidYMid slice" className="ciudad-img" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={alto} />
          <stop offset="1" stopColor={bajo} />
        </linearGradient>
      </defs>
      <rect width="320" height="160" fill={`url(#${id})`} />
      <circle cx="245" cy="92" r="22" fill="#f0b429" opacity="0.9" />

      {tipo === 'volcan' && (
        <>
          <polygon points="40,160 148,42 176,42 285,160" fill="#2a2230" />
          <polygon points="136,58 148,42 176,42 188,58 171,52 161,61 150,52" fill="#ececf0" />
          <rect x="0" y="132" width="320" height="28" fill="#17141b" />
          {[14, 58, 102, 190, 234, 278].map((x) => (
            <g key={x}>
              <rect x={x} y="118" width="30" height="42" fill="#d9cdb8" />
              <path d={`M${x + 8} 160 v-14 a7 7 0 0 1 14 0 v14z`} fill="#17141b" />
            </g>
          ))}
        </>
      )}

      {tipo === 'andes' && (
        <>
          <polygon points="0,110 70,50 130,100 190,40 260,100 320,60 320,160 0,160" fill="#2b3350" />
          <polygon points="0,130 90,85 170,125 250,80 320,120 320,160 0,160" fill="#3a2f3d" />
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={60 + i * 10} y={118 + i * 9} width={200 - i * 20} height="6" fill="#8a6a4a" opacity="0.8" />
          ))}
          {[96, 140, 184, 226].map((x) => (
            <polygon key={x} points={`${x},148 ${x + 14},138 ${x + 28},148`} fill="#b3122e" />
          ))}
          <rect width="320" height="12" y="148" fill="#17141b" />
        </>
      )}

      {tipo === 'desierto' && (
        <>
          <path d="M0 125 Q80 95 160 120 T320 110 V160 H0z" fill="#8c4a2a" />
          <path d="M0 145 Q100 120 200 142 T320 135 V160 H0z" fill="#5a2c1e" />
          <rect x="62" y="104" width="4" height="30" fill="#17141b" />
          <circle cx="64" cy="100" r="16" fill="#1f3a2b" />
          <circle cx="54" cy="106" r="10" fill="#1f3a2b" />
          <circle cx="76" cy="106" r="10" fill="#1f3a2b" />
        </>
      )}

      {tipo === 'dunas' && (
        <>
          <path d="M0 120 Q70 80 150 118 T320 100 V160 H0z" fill="#b8692f" />
          <path d="M0 145 Q90 118 190 145 T320 130 V160 H0z" fill="#7a3d20" />
          <ellipse cx="86" cy="148" rx="34" ry="6" fill="#2a6f86" opacity="0.8" />
          <path d="M86 146 Q84 122 80 108" stroke="#17141b" strokeWidth="4" fill="none" />
          <path d="M80 108 q-18 -4 -26 6 M80 108 q-4 -16 -18 -18 M80 108 q8 -14 24 -12 M80 108 q16 0 24 12" stroke="#2f6b3d" strokeWidth="4" fill="none" />
        </>
      )}

      {tipo === 'costa' && (
        <>
          <rect y="104" width="320" height="56" fill="#123a52" />
          {[0, 1, 2, 3].map((i) => (
            <path key={i} d={`M0 ${116 + i * 11} q20 -8 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0`} stroke="#6fb4d0" strokeWidth="2" fill="none" opacity="0.55" />
          ))}
          <path d="M0 150 Q120 128 320 146 V160 H0z" fill="#c9a36b" />
        </>
      )}
    </svg>
  )
}

// Si existe public/assets/ciudades/<ciudad>.jpg se muestra esa foto;
// si no, se muestra la ilustración de respaldo.
export function CiudadImg({ ciudad }) {
  const [falla, setFalla] = useState(false)
  const slug = ciudad
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, '-')
  if (falla) {
    return (
      <div role="img" aria-label={`Ilustración de ${ciudad}`}>
        <Escena tipo={ESCENAS[ciudad] || 'costa'} />
      </div>
    )
  }
  return (
    <img
      className="ciudad-img"
      src={`/assets/ciudades/${slug}.jpg`}
      alt={`Vista de ${ciudad}`}
      onError={() => setFalla(true)}
    />
  )
}
