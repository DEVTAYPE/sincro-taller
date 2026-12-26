# Design

## Context

Motivación en proposal.md; comportamiento en `specs/`. Condicionan el diseño:

- Las capas, el glosario y la regla de `userId` en el repositorio de pedidos ya están en `CLAUDE.md`.
- `validate(schema)` reemplaza `req.body` por el resultado y envía un solo mensaje por campo, el primero. `error-handler.ts` es el único lugar que escribe errores.
- El modelo `Order` ya tiene todas las columnas: `dueDate` es `DATE`, los importes son enteros de 32 bits y `trackingToken` es único y no tiene valor por defecto.
- `packages/schemas` es un solo archivo sin pruebas. Los diagramas 1 y 3 fijan el orden de los middlewares y el texto «Este enlace no es válido».

Antes de escribir este plan se probaron, fuera del repositorio, los puntos dudosos con las versiones instaladas (Prisma 7.10.1, Zod 4.6.7, Express 5.3.0) y PostgreSQL 17. Los resultados se citan en cada decisión.

## Goals / Non-Goals

**Goals:**

- Que la web solo tenga que importar los esquemas y llamar a las rutas.
- Que la seguridad ante cambios simultáneos dependa de la base y no del orden en que lleguen las peticiones.
- Que ningún dato enviado por el cliente termine en un 500 porque PostgreSQL lo rechaza.

**Non-Goals:**

- Convertir céntimos a soles para llenar el formulario de edición: corresponde al cambio de las pantallas.
- Texto en español de cada estado: es de la web.

## Decisions

### 1. Nombres nuevos

| En la solicitud | En el código |
| --- | --- |
| Total y adelanto en soles | `total`, `deposit` (texto); en céntimos siguen siendo `totalCents`, `depositCents` |
| `pedidos`, `total`, `pagina`, `totalPaginas` | `orders`, `total`, `page`, `totalPages` |
| `simularFallo`, `PERMITIR_FALLO_SIMULADO` | `simulateFailure`, `ALLOW_SIMULATED_FAILURE` |

El sufijo `Cents` distingue las dos unidades. `total` y `deposit` se agregan al glosario de `CLAUDE.md`.

En `packages/schemas`, `index.ts` pasa a reexportar `health.ts`, `auth.ts`, `error.ts`, `money.ts` y `order.ts`. Los del pedido:

| Esquema | Tipo | Uso |
| --- | --- | --- |
| `orderSchema` | `OrderInput` | Cuerpo de `POST` y `PUT`, y formulario |
| `statusChangeSchema` | `StatusChangeInput` | Cuerpo del `PATCH` |
| `orderQuerySchema` | `OrderQuery` | Parámetros del listado y de la URL de la web |
| `orderResponseSchema` | `OrderResponse` | Un pedido |
| `orderListResponseSchema` | `OrderListResponse` | Listado; cada elemento es un pedido completo |
| `trackingResponseSchema` | `TrackingResponse` | Seguimiento |

`ORDER_STATUSES` es la lista de estados en el orden del ciclo. De ella salen el tipo `OrderStatus`, la regla de avance de la API y, después, el botón «Siguiente estado» de la web.

### 2. El esquema valida y normaliza, pero no convierte los importes

`orderSchema` recorta espacios y deja `total` como texto (`"350.50"`). El servicio lo convierte con `solesToCents`, de `money.ts`. Si el esquema devolviera céntimos, la web validaría y enviaría ya convertido lo que la API espera en soles.

- **Texto y no número JSON**: es lo que entrega un campo de formulario, y un número ya puede traer error de redondeo.
- **`solesToCents` no usa decimales**: separa por el punto, completa a dos cifras y une. En una muestra de un millón de importes no falló ninguno; truncar `Number(x) * 100` falló en 48 432.
- **Límite de S/ 999999.99**: evita superar el entero de 32 bits de la columna.

*Alternativa:* aceptar también números; obliga a mantener dos formas del mismo dato.

### 3. Adelanto ≤ total aunque falle otro campo

Zod omite las reglas entre campos si alguno es inválido: quien olvida el nombre no vería el error del adelanto hasta el segundo intento. Se usa la opción `when` de `refine`, que la ejecuta cuando `total` y `deposit` son válidos. El error se asigna a `deposit`.

`when` no basta si otro campo usa `abort: true`: Zod también omite la regla. Se vio al aplicar el grupo 1, porque el prototipo no lo probó. Por eso los demás campos cortan en el primer fallo con `.pipe()`, y una prueba recorre cada uno.

### 4. Mensajes

| Campo | Vacío o ausente | Inválido |
| --- | --- | --- |
| `customerName` | Ingresa el nombre del cliente | El nombre no puede superar los 100 caracteres |
| `customerPhone` | Ingresa el teléfono del cliente | Ingresa un teléfono válido |
| `garment` | Ingresa la prenda | La prenda no puede superar los 100 caracteres |
| `measurements` | Revisa las medidas | Ingresa una medida entre 1 y 300 cm (en `measurements.bust`, etc.) |
| `dueDate` | Ingresa la fecha de entrega | Ingresa una fecha válida |
| `total` | Ingresa el total | Ingresa el total en soles, con máximo 2 decimales · El total debe ser mayor que cero · El total no puede superar S/ 999999.99 |
| `deposit` | Ingresa el adelanto. Si no hubo, escribe 0 | Ingresa el adelanto en soles, con máximo 2 decimales · El adelanto no puede superar el total |
| `notes` | (opcional) | Revisa las notas (si no es texto) · Las notas no pueden superar los 1000 caracteres |
| `status` | Elige un estado válido | Elige un estado válido |

- El teléfono acepta un `+` inicial y de 6 a 15 dígitos, separados por espacios o guiones: hay clientes con número fijo o extranjero.
- `deposit` y `measurements` son obligatorios aunque valgan `0` o `{}`. Con un valor por defecto, un `PUT` que los olvide los borraría sin aviso.
- Las medidas son números: el formulario convierte cada una y omite las vacías.

### 5. La fecha es texto fuera del repositorio

`dueDate` es `string` en el esquema, el dominio y la respuesta. Solo el repositorio usa `Date`: `new Date("2026-12-25")` es medianoche UTC, lo que Prisma espera para una columna `DATE`, y `toISOString().slice(0, 10)` la devuelve. Se comprobó con el proceso en Lima, Kiritimati y UTC.

El rango 2000–2099 detecta un error real: en un campo de fecha, escribir el año «26» produce `0026`. Las fechas pasadas se aceptan porque editar un pedido ya entregado debe funcionar.

### 6. Listado

- **Los parámetros se leen en el controlador**, con `orderQuerySchema.parse(req.query)`. En Express 5 `req.query` no se puede reemplazar, así que `validate` no sirve; tampoco hace falta, porque cada parámetro tiene su `.catch()` y el esquema nunca falla.
- **`q` escapa `%`, `_` y `\`** en el repositorio. Prisma no lo hace: en el prototipo, buscar `%` devolvió todos los pedidos.
- **Una página posterior a la última** responde vacía con su `totalPages`. Así la web distingue «no hay pedidos» de «esa página no existe».
- **Sin índice nuevo.** Con 10 000 pedidos de 100 talleres, la consulta tardó 3 ms sin índice y 0,1 ms con uno por `(userId, dueDate, id)`. No justifica una migración en el MVP; ese es el índice que se agregaría.

### 7. Repositorio sin excepciones

`order-repository.ts` declara el port. Todos los métodos reciben `userId` en un objeto, salvo `findByTrackingToken`.

| Método | Consulta | Si no hay pedido |
| --- | --- | --- |
| `list` | `findMany` y `count` con el mismo filtro | Lista vacía |
| `findById` | `findFirst` con `id` y `userId` | `null` |
| `create` | `create` | — |
| `update` | `updateManyAndReturn` con `id` y `userId` | `null` |
| `delete` | `deleteMany` con `id` y `userId` | `false` |
| `advanceStatus` | `updateManyAndReturn` con `id`, `userId` y estado de origen | `null` |
| `findByTrackingToken` | `findUnique` | `null` |

`update` y `delete` de Prisma lanzan un error propio cuando no encuentran la fila, y habría que traducirlo. Con las variantes `Many`, el filtro por taller va en la misma sentencia y el resultado vacío basta. El servicio convierte `null` en `OrderNotFoundError`.

Las medidas se leen con `measurementsSchema.parse`: la columna es JSON sin tipo, y así no hace falta una conversión forzada.

### 8. Cambio de estado en una sola sentencia

El destino determina el único origen posible: `previousStatus("CUTTING")` es `PENDING`. El servicio pide `advanceStatus({ userId, id, from, to })`, que Prisma envía como un solo `UPDATE … WHERE id AND userId AND status = from RETURNING …`. Si dos coinciden, PostgreSQL hace esperar a la segunda, vuelve a evaluar su condición y ya no encuentra la fila.

Si no se actualizó nada, una lectura distingue 404 de 409.

La prueba bloquea la fila con `SELECT … FOR UPDATE`, envía dos `PATCH`, espera a que ambos estén detenidos y la libera. En el prototipo, leer y luego escribir dejó pasar los dos; la sentencia única, solo uno. Lanzar dos peticiones sin el bloqueo no siempre detectaría el error.

El cuerpo lleva el destino, y no solo «avanza»: con una orden sin destino, un doble clic avanzaría dos estados. *Alternativas:* una transacción con bloqueo o una columna de versión; más pasos para la misma garantía.

### 9. Fallo simulado

`simulateFailure` va en la ruta del `PATCH`, después de `requireAuth` y `validate` y antes del controlador, como en el diagrama 1. Lanza un `Error` común y no un `HttpError`: recorre el mismo camino que un fallo real, la web recibe el mismo cuerpo y el registro del servidor dice que fue simulado.

`readConfig` lee `ALLOW_SIMULATED_FAILURE` con la regla de `COOKIE_SECURE`: `true`, `false` o no arranca. `createApp` recibe `allowSimulatedFailure`.

### 10. Errores y datos que PostgreSQL rechaza

`domain/errors.ts` agrega tres errores que `error-handler.ts` traduce: `OrderNotFoundError` (404), `InvalidTrackingLinkError` (404) y `StatusChangeNotAllowedError` (409).

En el prototipo, estos datos producían un 500:

| Dato | Se resuelve en |
| --- | --- |
| `:id` que no es un UUID | `router.param("id")`, que lanza `OrderNotFoundError`. Se ejecuta después de `requireAuth` |
| Token con caracteres inválidos | `isTrackingToken`, junto a `generateTrackingToken`, antes de consultar |
| Importe mayor que 32 bits o año `0000` | Límites de `orderSchema` |
| Carácter nulo en un texto o en `q` | El esquema lo elimina junto con los espacios |

### 11. Archivos de la API

```
apps/api/src/
  domain/          order.ts (Order, calculateBalance)  order-status.ts (previousStatus)
                   errors.ts  tracking-token.ts
  application/     order-service.ts  ports/order-repository.ts
  infrastructure/  database/prisma-order-repository.ts
  http/            controllers/order-controller.ts
                   routes/order-routes.ts  routes/tracking-routes.ts
                   middlewares/simulate-failure.ts
```

El seguimiento usa el mismo servicio y controlador, pero su propio enrutador: el de pedidos aplica `requireAuth` a todas sus rutas. El servicio copia campo por campo las respuestas, como `toSessionUser`: un dato nuevo del pedido no aparece en el seguimiento por accidente.

### 12. Pruebas

- **`packages/schemas` recibe Vitest.** Sus reglas son funciones puras y no necesitan base de datos. Para no compilar las pruebas en `dist`, usa `tsconfig.build.json`, como la API.
- **Rutas con Supertest y la base de pruebas.** Los mensajes se comparan con el texto literal de la especificación y con los del esquema. `schemaMessages` pasa de la prueba del login a `testing/`, para usarla también aquí.
- **`logInWorkshop`** en `testing/` crea un taller e inicia sesión con `request.agent`, que conserva la cookie.
- **`createAppWithDatabase`** pasa a recibir `{ cookie, allowSimulatedFailure }`. Cambia una llamada en `auth-routes.test.ts`.

## Risks / Trade-offs

- [El orden ascendente muestra primero los entregados más antiguos cuando no hay filtro] → Es lo pedido. La pantalla puede abrir con un filtro de estado; se decide con ella.
- [Buscar «oscar» no encuentra «Óscar»] → Solo se pidió ignorar mayúsculas. Ignorar tildes exige una extensión de PostgreSQL y una migración.
- [`PUT` recibe soles y `GET` devuelve céntimos] → Los nombres lo indican. La web convertirá al abrir la edición.
- [Dos ediciones simultáneas: gana la última] → Aceptado en el MVP; el estado no se ve afectado.
- [`ALLOW_SIMULATED_FAILURE=true` en producción permite provocar errores 500] → Solo a quien tiene sesión y sin modificar datos. Viene desactivado.
- [Un pedido borrado no se recupera] → La confirmación corresponde a la pantalla.
