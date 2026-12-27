# Proposal

## Why

La API ya permite iniciar sesión y consultar pedidos, pero la web solo muestra una comprobación de salud: un taller no puede usarla. Este cambio trae las dos primeras pantallas y, con ellas, tres puntos del núcleo: los filtros en la URL, la búsqueda sin respuestas viejas y los estados de carga, error y vacío.

## What Changes

- **`/login`**: formulario validado con el esquema compartido, con el error junto a cada campo y un aviso general si las credenciales son incorrectas.
- **Rutas protegidas** con `GET /api/auth/me`. Sin sesión, o si vence, la web va a `/login` y después vuelve a la ruta interna donde estaba.
- **Cerrar sesión**, que además borra de la memoria de la web los datos del taller.
- **`/pedidos?status=&q=&page=`**: la URL es la única fuente de los filtros. Estado y página crean historial; la búsqueda no. Cambiar el estado o la búsqueda vuelve a la página 1, y «Atrás» restaura resultados, filtro y campo de búsqueda.
- **Listado** con cliente, prenda, estado, fecha de entrega y saldo en soles.
- **Componentes comunes** de carga, error con «Reintentar» y vacío. Se distinguen «aún no hay pedidos», «ningún resultado con estos filtros» y una página fuera de rango.
- **Búsqueda sin respuestas viejas**: una petición reemplazada se cancela y su respuesta nunca llega a la pantalla. Al escribir seguido se hace una sola petición, con el texto final.
- **Estilos propios** con variables de CSS, para celular y teclado.
- **Pruebas de la web**: `npm test` desde la raíz las incluye.
- **BREAKING**: la comprobación de salud pasa de `/` a `/salud`. La raíz lleva ahora a `/pedidos`.

Los nombres de la solicitud que estaban en español siguen las reglas de `CLAUDE.md`: el parámetro `estado` es `status`, con el código como valor (`status=CUTTING`), y la pantalla muestra «En corte». Las rutas del navegador siguen en español. En `apps/web` no queda ningún nombre por convertir.

Fuera de alcance: crear, editar y eliminar pedidos, su ficha, el seguimiento, Playwright y cambios en la API.

## Capabilities

### New Capabilities

- `acceso-web`: entrada y salida del taller en la web: formulario de inicio de sesión, páginas protegidas, regreso a la ruta anterior y cierre de sesión.
- `listado-de-pedidos`: pantalla donde el taller consulta sus pedidos, con filtros, página y búsqueda guardados en la URL.

### Modified Capabilities

- `salud-del-servicio`: la página que muestra el estado del servicio está en `/salud` y no exige sesión.

## Impact

- **Código**: `apps/web`. No cambian `apps/api`, `packages/schemas` ni la base de datos.
- **Dependencia de `apps/web`**: `react-router` 8, ya previsto en el stack. Desde esa versión no existe el paquete `react-router-dom`.
- **Dependencias de desarrollo de `apps/web`**: `vitest`, en la misma versión que el resto del repositorio; `msw` 3; `@testing-library/react`, `@testing-library/user-event` y `@testing-library/dom`, que la primera exige.
- **Aprobado por Desarrollador (taypedev) el 2026-12-26**, porque no estaba en la solicitud: `jsdom`, dependencia de desarrollo de `apps/web`. Es el navegador simulado que Vitest necesita para mostrar componentes.
- **Aprobado también**: subir `engines.node` de `>=22.18` a `>=22.22.2`, el mínimo que piden `react-router` 8 y `jsdom` 31.
- **Documentación**: «Capas de la web» en `CLAUDE.md`.
