# Design

## Context

Motivación en proposal.md; comportamiento en `specs/`. Condicionan el diseño:

- `GET /api/tracking/:token` ya responde solo los cuatro campos, y `trackingResponseSchema` descarta cualquier otro.
- Solo `ProtectedPage` consulta `/api/auth/me` y muestra la cabecera. `/login` y `/salud` ya están fuera de ella.
- `OrderFallback` resuelve carga, error y pedido inexistente en la ficha, pero ofrece «Volver a los pedidos», un enlace interno.
- `ui` no puede importar `ApiError`: los hooks traducen los fallos.

Se probó, fuera del repositorio y con las versiones instaladas, lo único que el proyecto aún no usa: React 19.3.1 lleva a `<head>` un `<meta>` declarado en un componente, no lo repite al cambiar de estado y lo quita al salir de la página.

## Goals / Non-Goals

**Goals:**

- Que la página dependa solo del token: ni de la sesión ni de otra pantalla.
- Reutilizar lo que ya existe antes que crear componentes.

**Non-Goals:**

- Actualizar el estado cada cierto tiempo. Basta con consultar otra vez al volver a la pestaña (decisión 2).

## Decisions

### 1. Archivos

```
apps/web/src/
  app.tsx *                            + la ruta, junto a /login y /salud
  infrastructure/  orders-api.ts *     + fetchTracking
  application/     use-tracking.ts     la consulta y su fallo traducido
                   use-order.ts *      exporta isNotFound
  ui/molecules/    datum.tsx           sale de order-sheet.tsx, sin cambios
  ui/organisms/    tracking-summary.tsx   los cuatro datos y la lista de estados
                   order-sheet.tsx *   importa Datum
  ui/pages/        tracking-page.tsx   tracking-page.test.tsx
  styles.css *
  testing/         server.ts *         + GET /api/tracking/:token
```

`*` ya existe y se modifica. `fetchTracking` va en `orders-api.ts` porque en la API también lo atiende el controlador de pedidos.

### 2. La consulta

`useTracking(token)` sigue a `useOrder`: devuelve `tracking`, `failure` con `message` e `isNotFound`, y `refetch`. Su clave es `["tracking", token]`, y el token se codifica en la dirección como el `id` en `orderPath`.

La página comprueba en este orden: enlace no válido, datos, y carga o error. Así, si falla una actualización al volver a la pestaña, los datos siguen a la vista, como en la ficha.

**Una actualización fallida no es la última.** La regla general no repite una consulta fallida al volver a la pestaña, para que «Reintentar» no desaparezca con el foco dentro. Pero TanStack Query da por fallida también la que conserva sus datos: bastaría un momento sin señal para que el cliente viera el estado viejo hasta recargar. `useTracking` tiene su propio `refetchOnWindowFocus`: con datos consulta siempre, salvo tras un 404. Si insistiera, un fallo de red posterior volvería a mostrar los datos del pedido eliminado.

*Alternativa:* corregir la regla general, en `query-client.ts`, que también usa la ficha. El listado muestra «Reintentar» aunque tenga datos, y volver a la pestaña se lo quitaría. Además, de la ficha se puede salir y volver a entrar; esta página no tiene enlaces.

### 3. Carga, error y enlace no válido con las piezas existentes

La página combina `PageLayout`, `Loading` y `ErrorState`, con los textos de la ficha: «Cargando el pedido…» y «No pudimos cargar el pedido». La región `role="status"` existe también durante el error, y la carga no lleva título: el que llega con la respuesta es nuevo y recibe el foco. El enlace no válido lleva como título el mensaje de la API y una sola indicación: «Pide al taller que te lo envíe otra vez». Lleva además una `key`: si el pedido se elimina con la página abierta, sin ella React solo cambiaría el texto del título que ya estaba, el foco no se movería y un lector de pantalla podría no decir nada.

*Alternativa:* reutilizar `OrderFallback`. Habría que quitarle el enlace y cambiarle el título con opciones que solo usaría esta página, o partirlo en dos y tocar la ficha y la edición, para ahorrar unas ocho líneas.

### 4. Los cuatro datos

`TrackingSummary` es una sola `<dl>` con las clases de la ficha, `order-sheet` y `order-sheet__data`: un dato por línea en el celular y cuatro columnas en pantallas anchas, justo una para cada dato. Usa `formatCents` y `formatDate`. El título es «Seguimiento del pedido», también en la pestaña: no lleva datos del cliente, que quedarían en el historial.

`Datum` hoy es privado de `order-sheet.tsx`. Se mueve a `molecules` sin cambiarlo en vez de copiarlo.

### 5. La lista de estados

Es una `<ol>` que recorre `ORDER_STATUSES`, con los textos de `STATUS_LABELS`. El `<li>` actual lleva `aria-current="step"`, el `StatusBadge` que ya usa la ficha y el texto «(estado actual)». Los demás son solo texto: con cinco puntos de color, ninguno destacaría.

- **Se conserva la numeración del navegador.** Muestra el orden sin estilos propios. Además, con `list-style: none` Safari deja de anunciarla como lista, y muchos clientes la abrirán en un iPhone.
- **El texto visible no es un adorno.** No todos los lectores de pantalla anuncian `aria-current` en un elemento que no es un enlace.
- **Es una región `aria-live="polite"` con `aria-atomic`.** Al volver a la pestaña, el estado puede cambiar sin que nada más lo diga; la ficha también anuncia el suyo. Cambian dos elementos a la vez: sin `aria-atomic` se oiría primero «En corte», que ya no es el estado. Al abrir la página llega con su texto, y no se anuncia. Medido en Chrome, cambiando de pestaña: un aviso por cambio, 16 de 16 veces, y ninguno al abrir ni si el estado es el mismo.

### 6. `noindex` en la página

`TrackingPage` declara `<meta name="robots" content="noindex">` fuera de las condiciones: así está en la carga, el error, los datos y el enlace no válido.

*Alternativas:*

- En `index.html`: afectaría a todas las páginas, y la solicitud es solo para esta.
- Bloquear la ruta en `robots.txt`: el buscador no entraría a la página, no vería el `noindex` y aún podría mostrar la dirección si la encuentra en otro sitio.

### 7. Pruebas

Son las cinco de la solicitud y dos sobre volver a la pestaña, en `tracking-page.test.tsx`, con la aplicación completa y MSW. Lo demás se comprueba dentro de ellas, sin agregar casos:

| Prueba | Comprueba además |
| --- | --- |
| Datos correctos, con la sesión de un taller iniciada | Los cinco estados en orden, un solo `aria-current`, sin cabecera ni enlaces, título de la pestaña |
| Saldo cero | — |
| 404 | Foco en el título, sin «Reintentar» ni enlaces. El token lleva `%2F`: sin codificarlo, la petición iría a otra ruta |
| Error y reintento | Volver a la pestaña no quita «Reintentar». Carga anunciada, en la región que ya estaba durante el error, y foco en el título al llegar los datos |
| Acceso sin sesión | Ninguna petición a `/api/auth/me`, misma dirección y `noindex` |
| Actualización fallida y estado nuevo | Los datos siguen tras el fallo; la segunda vuelta consulta y anuncia la lista entera |
| Pedido eliminado con la página abierta | Foco en el título nuevo, y sin los datos, tampoco si la vuelta siguiente falla |

La primera usa una sesión a propósito: sin ella, la cabecera no podría aparecer y su ausencia no demostraría nada. En la última, el foco sale antes del título: si siguiera en él, la prueba pasaría también sin la `key`.

Las dos últimas salieron de la revisión: las cinco de la solicitud solo prueban el 404 y el error sin datos en memoria.

El ancho de 320 píxeles se comprueba en un navegador real: jsdom no dibuja la página.

## Risks / Trade-offs

- [Un buscador que no ejecuta JavaScript no ve el `noindex`] → Tampoco ve el pedido, que llega con JavaScript. Un encabezado `X-Robots-Tag` lo cubriría, pero depende del servidor que entregue la web, que aún no existe.
- [`/seguimiento` sin token, o un fallo al dibujar la página, muestra la página de error general, con «Ir a los pedidos»] → Se acepta: no expone datos, y quien no es del taller llega al login. Cambiarlo es un caso fuera de la solicitud.
- [En la primera página de un Chrome recién iniciado puede perderse el aviso de carga: se anunció 3 de 5 veces, y 25 de 25 en una pestaña nueva de un Chrome ya abierto] → Viene de `Loading`, que comparten todas las pantallas, y cambiarlo pide medirlas otra vez. El foco llega igual al título con los datos.
- [El cliente no sabe a qué taller escribir si el enlace no es válido] → La API no dice de quién es, y no debe: el enlace se lo dio el taller por un medio que ya conoce.
