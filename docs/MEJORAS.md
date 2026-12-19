# Mejoras del sistema de reservas (demostración)

> Todo es de **prueba**: ningún pago es real y nada se conecta a bancos, Stripe, Yape ni Plin.
> Todo corre en tu PC (`localhost`). No se cambia la red ni se usa la nube.

## Qué se agregó

| Mejora | Dónde está |
|---|---|
| **Pagos simulados** con tarjeta (estilo Stripe), Yape y Plin (QR falso), transferencia y pago en efectivo. Campos `payment_method`, `payment_status`, `payment_reference`, `amount_cents`, etc. El monto **siempre se recalcula en el servidor** | `backend/src/microservicios/pagos/`, `backend/src/services/pagos.service.js`, `frontend/src/pages/booking/Pago.jsx` |
| **Boleta / voucher** con n.º de reserva, n.º de boleta, monto, método y n.º de referencia. **Solo el pago en efectivo sale como PAGADO**; los demás quedan PENDIENTES hasta que el administrador los confirme | `frontend/src/pages/booking/Comprobante.jsx` |
| **Detección de fraude** (puntuación 0–100): límite por IP, intentos rápidos, país sospechoso y monto alto. Desde 70 puntos el pago queda **EN_REVISION** | `backend/src/microservicios/fraude/riesgo.js` |
| **Buscador por destino**: se escribe la ciudad (sin importar tildes) y se elige de la lista; botón para intercambiar origen/destino; «Hoy / Mañana / Elegir» | `frontend/src/components/Buscador.jsx` |
| **Rol administrador** (con usuario y contraseña): resumen, todas las reservas, confirmar/rechazar/cancelar pagos, viajes con ocupación («LLENO»), horarios, control de salida y llegada de las unidades, reclamos, sugerencias, devoluciones y cambios | `frontend/src/pages/admin/Admin.jsx`, `backend/src/services/admin.service.js` |
| **Reglas de fecha**: no se buscan fechas pasadas y no se puede reservar ni pagar cuando el bus ya salió | `viajes.validator.js`, `reservas.service.js`, `pagos.service.js` |
| **Asientos al azar** (entre 6 y 15 ocupados por salida, distintos en cada bus y salida) y se mantienen. El asiento elegido queda ocupado para los demás | `database/migrations/002_datos_demo.sql` |
| **Más salidas**: rutas demandadas 6 por día (05:00 a 23:30) y +2 en temporada alta (fin de año/verano y Fiestas Patrias); rutas poco demandadas 3 por día. 25 ciudades y 60 buses de demostración. Las salidas de las rutas demandadas se cargan para 14 días; las demás se crean (y se guardan) la primera vez que alguien las busca, **hasta 3 meses adelante** (por ejemplo, en diciembre ya se puede reservar enero y febrero) | `002_datos_demo.sql` (tabla `temporada`) |
| **Mapa del bus**: al elegir asiento se ve el conductor, la puerta, la escalera y el baño; los buses de 2 pisos (Cruzero Suite, Cruzero Evolution, Confort Suite) muestran ambos pisos, y los de 1 piso (Cruzero Plus, Ica Line Express, Confort) uno solo. Camas 160°/180° en filas de 2 + 1, semicamas 140° en filas de 2 + 2 | `frontend/src/components/MapaBus.jsx`, `003_pagos_fraude_admin.sql` |
| **Contacto del pasajero**: al poner los datos se elige **celular** (9 dígitos, empieza con 9) **o correo** (Gmail u otro). Se guarda en el pasajero | `frontend/src/components/CamposCuenta.jsx`, `reservas.validator.js` |
| **Cuentas de usuario**: al reservar (casilla «Crear una cuenta…») o en **Pasajero frecuente** se crea un usuario y contraseña. Con la cuenta se inicia sesión y se ven «Mis viajes». La contraseña se guarda **cifrada** (scrypt): nadie puede leerla | `backend/src/services/cuentas.service.js`, tabla `usuario_cliente` (003), `frontend/src/components/MisViajes.jsx` |
| **Marca «Powered by IntiTech»** al final de la página | `frontend/src/components/Marca.jsx` |
| **Diseño adaptable** a laptop, tablet y celular (se volvió a activar `responsive.css`, que se había desconectado) | `frontend/src/styles/mejoras.css` |
| **Pruebas**: unitarias (monto, fraude, tarjeta) y E2E con Playwright | `backend/test/`, `e2e/` |

## Base de datos

Scripts en `database/migrations/` (se ejecutan en orden):

- `001_esquema_transporte.sql`: estructura original (sin cambios).
- `002_datos_demo.sql`: datos de demostración. **Vacía y vuelve a generar** viajes, buses, asientos y reservas.
- `003_pagos_fraude_admin.sql`: **solo agrega** tablas (`orden_pago`, `intento_pago`, `solicitud`, `temporada`, `usuario_cliente`) y columnas (`reserva.id_orden`, `viaje.fecha_salida_real`, `viaje.fecha_llegada_real`; en `ruta`: `estado`, `motivo`, `estado_desde`, `frecuencia`, `created_at`). No borra nada. Se puede volver a ejecutar.
- `004_salidas_pasadas.sql`: tabla `salida_completada` y función `completar_salidas_pasadas()`. Las salidas que **ya partieron** se llenan con asientos de demostración dejando **1 a 3 libres al azar** (una sola vez por salida). No borra nada.

### Opción A — Docker (recomendada, base nueva y separada)

1. Abre **Docker Desktop** y espera a que diga *Engine running*.
2. En la terminal de VS Code, dentro de `Cruz-del-Sur`:
   ```
   docker compose --env-file backend/.env up -d
   ```
   La primera vez descarga la imagen `postgres:18-alpine` (~100 MB) y ejecuta los cuatro scripts (tarda 1 a 2 minutos; espera a que diga *healthy*).
   Revisa que esté lista con `docker compose --env-file backend/.env ps` (estado *healthy*).
3. En `backend/.env` cambia `DB_PORT=5432` por **`DB_PORT=5433`** (el contenedor usa 5433 para no chocar con tu PostgreSQL instalado).
4. Inicia el backend y el frontend como siempre (`npm run dev` en cada carpeta).

Para volver a tu PostgreSQL local, regresa `DB_PORT=5432`. Para borrar la base de Docker y crearla de nuevo: `docker compose --env-file backend/.env down -v`.

### Opción B — tu PostgreSQL local (sin Docker)

1. Haz una copia de seguridad: `pg_dump -U postgres -Fc -f database/backups/antes_mejoras.dump sistema_transporte_dev`
2. Ejecuta `003_pagos_fraude_admin.sql` y después `004_salidas_pasadas.sql` (agregan tablas; no borran nada).
3. Para tener las nuevas frecuencias y asientos al azar, ejecuta `002_datos_demo.sql` (**borra** las reservas de prueba anteriores) y luego otra vez `003`.

## Administrador

Las credenciales de la demo están en `backend/.env` (`ADMIN_USUARIO`, `ADMIN_CLAVE`, `ADMIN_SECRETO`).
Entra con el botón **«Acceso administración»** del pie de página.

Pestaña **«Usuarios»**: buscar cuentas por usuario, nombre, documento, celular o correo; **editar** nombre y contacto; **bloquear / activar**; y **restablecer contraseña** (genera una clave temporal que se muestra una sola vez para entregársela al cliente). Las contraseñas no se pueden ver porque se guardan cifradas.

Pestaña **«Rutas»**:

- **+ Agregar ruta**: origen y destino de la lista de ciudades o una **ciudad nueva** (se pide su departamento y se crea con su terminal), duración en horas, distancia (opcional) y frecuencia: **baja** (3 salidas por día) o **alta** (6 por día y más en temporada). Puede crear también la ruta de regreso. Las salidas se generan solas hasta 3 meses.
- **Pausar**: se debe escribir **el motivo** (por ejemplo «Carretera bloqueada por huaico»). La ruta deja de vender: quien la busque ve «La ruta … está pausada temporalmente: motivo». Las reservas que ya existían se mantienen; la columna «Reservas futuras» lleva a sus salidas para cambiarles la fecha o devolverlas. **Reanudar** la vuelve a vender.
- **Quitar**: la ruta sale de la venta y se anulan sus salidas futuras. No se permite si tiene reservas futuras (primero cambiar de fecha o devolver). No se borra de la base (guarda el historial): se ve con el filtro «Quitadas» y se puede **Restaurar**.

Pestaña **«Viajes y unidades»** → botón **«Ver asientos»** en cada salida: mapa del bus con los asientos libres, las reservas de clientes (azul) y los ocupados de demostración (rayados). Las salidas que ya partieron aparecen casi llenas (1 a 3 libres). Al tocar un asiento ocupado se ve el pasajero, su contacto, la reserva y el pago, y se puede:

- **Vaciar asiento**: queda libre para la venta.
- **Devolución (toda la reserva)**: libera todos sus asientos y el pago queda CANCELADO (simulado, no se devuelve dinero real).
- **Cambiar fecha**: mueve toda la reserva a otra salida de la misma ruta (hasta 3 meses), intentando conservar los mismos asientos. El monto no cambia.

En **«Reclamos y solicitudes»**, las solicitudes de cambio o devolución con n.º de reserva o boleta tienen el botón **«Gestionar…»**, que abre directamente esa reserva en el mapa. También se puede escribir el n.º (RES-… o B001-…) en «Viajes y unidades» → **«Abrir reserva»**.

## Pruebas

### Unitarias (no instalan nada; usan el runner que trae Node)

```
cd backend
npm test
```

### E2E con Playwright

Ya está instalado en `e2e/` (37 pruebas: reserva completa, gestión de rutas, pagos, fraude, administrador, fechas, límite de 3 meses, contacto, cuentas de usuario, asientos del panel (salidas pasadas, vaciar, devolución y cambio de fecha) y mapa del bus, en tamaño laptop y celular). Con Docker, el backend y la página encendidos:

```
cd e2e
npm test
```

Las pruebas usan su **propia base** (`sistema_transporte_pruebas`, en el mismo Docker) y sus propios servidores (backend 3001 y página 5175), que se encienden y apagan solos. Así no aparecen pagos de prueba en tu panel. La primera vez crean esa base (1 a 2 minutos). El reporte queda en `e2e/playwright-report` (`npm run reporte`).
Los casos de fraude usan IPs ficticias con la cabecera `X-Demo-IP` (solo funciona fuera de producción).

**Instalación** (ya hecha; repetir solo en otra computadora, o si al ejecutar dice que falta el navegador):

```
cd e2e
npm install
npx playwright install chromium
```

- `npm install` descarga **@playwright/test** (~10 MB), la librería para escribir y ejecutar las pruebas.
- `npx playwright install chromium` descarga un navegador Chromium de pruebas (~150 MB) en tu carpeta de usuario. Lo usa solo Playwright y no reemplaza tu navegador.

## Extensiones útiles de VS Code (opcionales)

- **Docker** (Microsoft): ver el contenedor y sus registros.
- **Playwright Test for VSCode** (Microsoft): ejecutar las pruebas E2E desde la barra lateral.

## Verlo en el celular con el reenvío de puertos de VS Code (temporal)

No instala nada: es una función incluida en VS Code. Crea un enlace `https://…devtunnels.ms` que pasa por los servidores de Microsoft.

1. Ten encendidos el backend (`npm run dev` en `backend`) y la página (`npm run dev` en `frontend`).
2. En VS Code abre el panel **Puertos** (Ctrl + J → pestaña *Puertos*) → **Reenviar un puerto** → escribe `5173`.
3. Inicia sesión con GitHub o Microsoft cuando lo pida.
4. Deja la visibilidad en **Privado**: solo entra quien inicie sesión con tu misma cuenta.
5. Copia la **Dirección reenviada** y ábrela en el celular (inicia sesión con la misma cuenta).
6. Al terminar: clic derecho en el puerto → **Dejar de reenviar el puerto**.

Solo hace falta el puerto 5173: la página reenvía `/api` al backend (ver `frontend/vite.config.js`).
No lo pongas en **Público** mientras el panel de administración use la clave de demostración.
