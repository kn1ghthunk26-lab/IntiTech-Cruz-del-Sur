// Campos de contacto (celular o correo) y de cuenta (usuario y contraseña).
function Error({ texto }) {
  if (!texto) return null
  return (
    <p className="error-campo" role="alert">
      <span aria-hidden="true">⚠️</span> {texto}
    </p>
  )
}

export function CampoContacto({ datos, setDatos, errores }) {
  const cambiar = (cambios) => setDatos({ ...datos, ...cambios })
  return (
    <fieldset className="contacto">
      <legend>¿Cómo te contactamos?</legend>
      <div className="contacto-opciones" role="radiogroup" aria-label="Medio de contacto">
        <label className={datos.contacto === 'CELULAR' ? 'opcion-contacto activa' : 'opcion-contacto'}>
          <input type="radio" name="contacto" checked={datos.contacto === 'CELULAR'} onChange={() => cambiar({ contacto: 'CELULAR' })} />
          📱 Celular
        </label>
        <label className={datos.contacto === 'CORREO' ? 'opcion-contacto activa' : 'opcion-contacto'}>
          <input type="radio" name="contacto" checked={datos.contacto === 'CORREO'} onChange={() => cambiar({ contacto: 'CORREO' })} />
          ✉️ Correo (Gmail u otro)
        </label>
      </div>
      {datos.contacto === 'CELULAR' ? (
        <label className="campo">
          Número de celular (9 dígitos)
          <input
            className={errores.celular ? 'invalido' : ''}
            value={datos.celular}
            inputMode="tel"
            maxLength={9}
            placeholder="9XXXXXXXX"
            autoComplete="off"
            onChange={(e) => cambiar({ celular: e.target.value.replace(/\D/g, '') })}
          />
          <Error texto={errores.celular} />
        </label>
      ) : (
        <label className="campo">
          Correo electrónico
          <input
            className={errores.correo ? 'invalido' : ''}
            type="email"
            value={datos.correo}
            placeholder="nombre@gmail.com"
            autoComplete="off"
            onChange={(e) => cambiar({ correo: e.target.value })}
          />
          <Error texto={errores.correo} />
        </label>
      )}
    </fieldset>
  )
}

export function CamposCuenta({ datos, setDatos, errores }) {
  const cambiar = (cambios) => setDatos({ ...datos, ...cambios })
  return (
    <div className="campos-cuenta">
      <label className="campo">
        Usuario
        <input
          className={errores.usuario ? 'invalido' : ''}
          value={datos.usuario}
          maxLength={30}
          autoComplete="off"
          autoCapitalize="none"
          onChange={(e) => cambiar({ usuario: e.target.value.toLowerCase().replace(/\s/g, '') })}
        />
        <Error texto={errores.usuario} />
      </label>
      <label className="campo">
        Contraseña
        <input
          className={errores.clave ? 'invalido' : ''}
          type="password"
          value={datos.clave}
          maxLength={72}
          autoComplete="new-password"
          onChange={(e) => cambiar({ clave: e.target.value })}
        />
        <Error texto={errores.clave} />
      </label>
      <label className="campo">
        Repite la contraseña
        <input
          className={errores.clave2 ? 'invalido' : ''}
          type="password"
          value={datos.clave2}
          maxLength={72}
          autoComplete="new-password"
          onChange={(e) => cambiar({ clave2: e.target.value })}
        />
        <Error texto={errores.clave2} />
      </label>
    </div>
  )
}
