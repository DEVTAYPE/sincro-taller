# Proposal

## Why

La ficha ya copia el enlace de seguimiento y la API ya lo responde, pero `/seguimiento/:token` muestra «No encontramos esta página». Este cambio agrega la página que abre el cliente para saber cómo va su pedido y cuánto le falta pagar.

## What Changes

- **Página pública `/seguimiento/:token`**, sin iniciar sesión y sin consultar de quién es la sesión. No muestra la cabecera del taller ni enlaces internos, tampoco si la abre un taller con su sesión iniciada.
- **Solo cuatro datos**: prenda, estado, fecha de entrega y saldo en soles. Con saldo cero dice «Pagado».
- **Los cinco estados como una lista ordenada**, con el actual marcado con el texto «(estado actual)» y con `aria-current="step"`.
- **Carga, error con «Reintentar» y enlace no válido.** Este último usa el mensaje de la API, «Este enlace no es válido», y no ofrece «Reintentar».
- **Al volver a la pestaña se consulta otra vez**, también si la vez anterior falló. Un lector de pantalla oye el estado nuevo, y un pedido eliminado pasa a «Este enlace no es válido».
- **Pensada primero para celular** y con `noindex`, para que los buscadores no la muestren.

Fuera de alcance: cambios en la API, avisos al cliente cuando cambia el estado, datos de contacto del taller y Playwright.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `seguimiento`: hoy solo describe la respuesta de la API. Agrega la página que ve el cliente, sin cambiar ningún requisito existente. Va aquí y no en una capacidad nueva porque su propósito ya es este, y `salud-del-servicio` también reúne la API y su página.

## Impact

- **`apps/web`**: una ruta, una página, su consulta a la API y pocos estilos. De la ficha solo se mueve a su propio archivo el componente que muestra un dato con su nombre, para usarlo en las dos pantallas.
- **`apps/api` y `packages/schemas`**: sin cambios. `GET /api/tracking/:token` y `trackingResponseSchema` ya existen.
- **Base de datos, dependencias y entorno**: sin cambios.
