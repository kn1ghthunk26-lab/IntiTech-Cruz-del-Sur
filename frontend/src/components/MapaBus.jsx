// Mapa del bus para elegir asientos: conductor, puerta, escalera, baño y pisos.
// La distribución sale de la base de datos (piso y tipo de cada asiento):
//  - camas (160° y 180°): filas de 2 + 1
//  - los demás: filas de 2 + 2

function Elemento({ icono, texto, clase = '' }) {
  return (
    <div className={`bus-elemento ${clase}`} role="img" aria-label={texto}>
      <span aria-hidden="true">{icono}</span>
      <small>{texto}</small>
    </div>
  )
}

// Agrupa los asientos de un piso en filas (2 + 2 o 2 + 1)
function filasDe(asientos) {
  const triple = asientos.some((a) => /16|18/.test(a.tipo || ''))
  const porFila = triple ? 3 : 4
  const filas = []
  for (let i = 0; i < asientos.length; i += porFila) filas.push(asientos.slice(i, i + porFila))
  return { filas, triple }
}

function Piso({ numero, asientos, dosPisos, banoAqui, boton }) {
  const { filas, triple } = filasDe(asientos)
  const tipos = [...new Set(asientos.map((a) => a.tipo).filter(Boolean))]
  const titulo = dosPisos ? `Piso ${numero}` : 'Bus de un piso'
  const hueco = (clave) => <span className="asiento-vacio" key={clave} aria-hidden="true" />

  return (
    <section className="bus-piso" aria-label={`${titulo}: ${asientos.length} asientos`}>
      <header className="bus-piso-titulo">
        <strong>{titulo}</strong>
        <span>
          {asientos.length} asientos{tipos.length ? ` · ${tipos.join(', ')}` : ''}
        </span>
      </header>

      <div className="bus-carroceria">
        <div className="bus-frente-texto" aria-hidden="true">▲ Frente del bus</div>
        {numero === 1 ? (
          <div className="bus-fila-especial">
            <Elemento icono="🧑‍✈️" texto="Conductor" clase="conductor" />
            <span className="pasillo" aria-hidden="true" />
            <Elemento icono="🚪" texto="Puerta" clase="puerta" />
          </div>
        ) : (
          <div className="bus-fila-especial">
            <Elemento icono="🪟" texto="Vista panorámica" clase="ancho" />
          </div>
        )}

        <div className="asientos" role="group" aria-label={`Asientos del ${titulo.toLowerCase()}`}>
          {filas.map((fila) => (
            <div className="asientos-fila" key={fila[0].numero}>
              {boton(fila[0].numero)}
              {fila[1] ? boton(fila[1].numero) : hueco('b')}
              <span className="pasillo" aria-hidden="true" />
              {triple
                ? fila[2] ? boton(fila[2].numero) : hueco('c')
                : [fila[2] ? boton(fila[2].numero) : hueco('c'), fila[3] ? boton(fila[3].numero) : hueco('d')]}
            </div>
          ))}
        </div>

        <div className="bus-fila-especial">
          {dosPisos && <Elemento icono="🪜" texto={numero === 1 ? 'Escalera al piso 2' : 'Escalera al piso 1'} />}
          {banoAqui && <Elemento icono="🚻" texto="Baño" />}
        </div>
      </div>
    </section>
  )
}

export function MapaBus({ asientos, servicio, boton }) {
  const pisos = [...new Set(asientos.map((a) => a.piso || 1))].sort((a, b) => a - b)
  const dosPisos = pisos.length > 1
  return (
    <div className="mapa-bus">
      <p className="mapa-bus-unidad">
        {servicio ? <strong>{servicio}</strong> : <strong>Unidad de demostración</strong>}
        <span className="chip">{dosPisos ? '🚌 Bus de 2 pisos' : '🚌 Bus de 1 piso'}</span>
      </p>
      <div className={dosPisos ? 'bus-pisos dos' : 'bus-pisos'}>
        {pisos.map((p) => (
          <Piso
            key={p}
            numero={p}
            dosPisos={dosPisos}
            banoAqui={p === 1 || servicio === 'Confort Suite'}
            asientos={asientos.filter((a) => (a.piso || 1) === p).sort((a, b) => a.numero - b.numero)}
            boton={boton}
          />
        ))}
      </div>
    </div>
  )
}
