# Proposal

## Why

La API ya avanza el estado de un pedido, lo elimina y genera su enlace de seguimiento, pero la ficha solo muestra datos. Este cambio la completa y, con ella, el punto 3 del núcleo: un cambio de estado que se ve al instante y que, si falla, se revierte y lo explica.

## What Changes

- **Botón que nombra el estado siguiente**, como «Pasar a En corte», en `/pedidos/:id`. La ficha y el listado cambian al instante y, si falla, vuelven al estado anterior. Al terminar se consultan otra vez los datos.
- **Aviso anunciado si falla.** Si el pedido ya había cambiado en otro lugar (409), el aviso lo explica y la ficha muestra el estado real. Si ya se salió de la ficha, el aviso aparece en la página que esté abierta.
- **Un cambio a la vez**: el botón queda bloqueado mientras hay uno en curso. Un pedido entregado no tiene botón, y el foco pasa al título en vez de perderse.
- **Casilla «Simular fallo del servidor»**, visible solo en modo prueba, para demostrar la reversión. Se documenta en `README.md`.
- **Eliminar el pedido**, con un diálogo de confirmación. No es optimista: la web espera a la API antes de volver al listado.
- **Copiar el enlace de seguimiento**, con un aviso que dice si se copió.

Los nombres de la solicitud que estaban en español siguen las reglas de `CLAUDE.md`, como en `api-pedidos`: `X-Simular-Fallo` es `X-Simulate-Failure`, el único que la API reconoce, y `VITE_MODO_PRUEBA` es `VITE_TEST_MODE`.

La solicitud no lo dice, pero hace falta para cumplirla:

- **Comprobar el taller antes de cambiar el estado y de eliminar.** Lo dejó anotado `web-formulario-pedido`: si otro taller inició sesión en otra pestaña, no se envía nada.
- **Anunciar el estado nuevo** a un lector de pantalla. Sin eso, solo se enteraría de los fallos.
- **`README.md`**: no existe. Se crea con lo mínimo para arrancar en desarrollo y el modo prueba. El resto llega con el arranque por `docker compose up`.

Para tener en cuenta al revisar:

- **El enlace copiado todavía no abre nada útil.** `/seguimiento/:token` llega en un cambio posterior: hasta entonces muestra «No encontramos esta página».
- **El modo prueba necesita dos variables**: `VITE_TEST_MODE` muestra la casilla y `ALLOW_SIMULATED_FAILURE`, que ya existe, permite el fallo en la API. Con solo la primera, el estado avanza con normalidad.

Decidido el 2026-12-27, al revisar este plan. Desarrollador (taypedev) dejó la elección a la IA según la experiencia de uso:

- **El aviso sigue a quien sale de la ficha.** La pantalla ya le mostró el estado nuevo: sin aviso, creería que el pedido avanzó.

Fuera de alcance: página pública de seguimiento, Playwright y cambios en el código de la API.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `ficha-del-pedido`: agrega el avance de estado optimista, su reversión y sus avisos, el fallo simulado, la eliminación con confirmación y la copia del enlace. No cambia ningún requisito existente.
- `listado-de-pedidos`: agrega que, al volver de la ficha, el listado ya refleja el cambio de estado o la eliminación.
- `acceso-web`: la comprobación del taller, que hoy se hace al guardar un pedido, se hace también al cambiar su estado y al eliminarlo.

## Impact

- **`apps/web`**: ficha, dos operaciones nuevas en las llamadas a la API, sus hooks y estilos. «Editar pedido» deja de ser el botón principal de la ficha: ahora lo es el cambio de estado.
- **`apps/api` y `packages/schemas`**: sin cambios. Las rutas, el encabezado y los esquemas ya existen.
- **Base de datos y dependencias**: sin cambios.
- **Entorno**: variable opcional `VITE_TEST_MODE`, con su `apps/web/.env.example`. Desarrollador (taypedev) la agrega a `apps/web/.env` cuando quiera usarla.
- **Documentación**: `README.md`, el glosario de `CLAUDE.md` y el texto del botón en el diagrama 3.
