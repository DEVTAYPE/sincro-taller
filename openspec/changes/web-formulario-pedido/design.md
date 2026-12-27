# Design

## Context

Motivación en proposal.md; comportamiento en `specs/`. Condicionan el diseño:

- `orderSchema` ya valida todo el pedido, con `total` y `deposit` como texto en soles y las medidas como números. La API responde 400 con `errors`, de ruta a mensaje: `customerPhone`, `measurements.bust`.
- `ApiError` conserva `status` y `message`, pero descarta `errors`. `ui` no puede importar `ApiError`: ESLint lo impide.
- `packages/schemas` tiene `solesToCents`, y no la conversión contraria. La lista de medidas existe, pero no se exporta.
- El login ya fija el patrón de formulario: campos no controlados, `noValidate`, `toFieldErrors`, `flushSync` antes de mover el foco y `aria-disabled` en el botón.
- `PageTitle` recibe el foco al montarse. `readReturnPath` lee del estado del historial una ruta interna.
- El cambio anterior dejó anotado que un 401 al guardar no pasa por `QueryCache`.

Antes de escribir este plan se probaron, fuera del repositorio, los puntos dudosos con las versiones instaladas (React 19.3.1, React Router 8.5.5, TanStack Query 5.108.9, Zod 4.6.7, Vite 8.4.6):

| Duda | Resultado |
| --- | --- |
| ¿Basta `isPending` para evitar el doble envío? | No siempre. Dos envíos en el mismo instante hicieron 2 peticiones, porque `isPending` cambia recién en la siguiente actualización. Con una referencia, 1 |
| ¿Distingue hoy la web un fallo informado por la API de uno sin respuesta? | No siempre. Un 201 cortado a la mitad, con el pedido ya creado, y el 502 del proxy con la API apagada dan el mismo «Inténtalo de nuevo» que un 500 de la API |
| ¿Se actualiza el formulario si llegan datos más nuevos que los de la memoria? | No. La consulta pasó de «viejo» a «nuevo» y el campo siguió en «viejo» |
| ¿Desaparece el error al reintentar una consulta que ya tenía datos? | No. Sigue en `error` hasta la respuesta; solo cambia `isFetching` |
| ¿Sobrevive a una recarga el estado del historial? | Sí, y el aviso volvería a aparecer. `useNavigationType` distingue el caso: `REPLACE` al guardar, `POP` al recargar |
| ¿Se puede mover el foco desde el `onError` de `mutate`? | Sí, con `flushSync` antes, sin avisos de React y sin perder lo escrito |
| ¿Se puede validar un solo campo con `orderSchema.shape`, que tiene `refine`? | Sí. `shape.total` devuelve además el texto ya recortado |
| ¿Qué ve el usuario en el listado al volver? | Con `invalidateQueries`, la lista vieja y luego la nueva. Con `removeQueries`, la carga y luego la nueva |

## Goals / Non-Goals

**Goals:**

- Que un error se muestre por un solo camino, venga del formulario o de la API: así no pueden verse distinto.
- Que la web no contenga ninguna regla ni mensaje del pedido.
- Que ningún fallo invite a crear dos veces el mismo pedido.
- Que el aviso y la consulta del pedido sirvan después para cambiar el estado y eliminar.

**Non-Goals:**

- Avisar al salir con cambios sin guardar y guardar borradores.
- Detectar que dos personas editan el mismo pedido a la vez: la API no tiene versión del pedido.
- Mostrar el enlace de seguimiento en la ficha.
- Renovar la sesión con el uso y reconocer en la API un envío repetido. Las decisiones 7 y 8 dejan anotado cómo se harían.

## Decisions

### 1. Nombres nuevos

| En la solicitud | En el código |
| --- | --- |
| Formulario de pedido | `OrderForm`, en `NewOrderPage` y `EditOrderPage` |
| Ficha | `OrderPage` y, para sus datos, `OrderSheet`. `OrderDetails` ya es un tipo de la API con otro significado |
| Aviso después de guardar | `notice` |
| De céntimos a soles | `centsToSoles` |

### 2. Archivos

```
packages/schemas/src/
  money.ts            + centsToSoles
  order.ts            exporta MEASUREMENTS
apps/web/src/
  app.tsx             + /pedidos/nuevo, /pedidos/:id y /pedidos/:id/editar, dentro de ProtectedPage
  domain/             order-form.ts     measurements.ts   notice.ts
  infrastructure/     api-client.ts *   orders-api.ts *
  application/        use-order.ts      use-save-order.ts
  ui/atoms/           text-area.tsx
  ui/molecules/       form-field.tsx *  status-badge.tsx
  ui/organisms/       order-form.tsx    order-sheet.tsx   order-list.tsx *
  ui/templates/       order-fallback.tsx
  ui/pages/           new-order-page.tsx  edit-order-page.tsx  order-page.tsx
                      orders-page.tsx *   protected-page.tsx *
  testing/            server.ts *       error-of.ts
```

`*` ya existe y se modifica. `error-of.ts` sale de `login-page.test.tsx`, para que las dos pruebas comprueben la asociación del error de la misma forma. `status-badge.tsx` sale de `order-list.tsx`, porque la ficha muestra el mismo estado.

### 3. De los campos al esquema

`readOrderForm(formData)`, en `domain/`, arma lo que recibe `orderSchema.safeParse`. Cada campo se llama como la ruta de su error (`customerPhone`, `measurements.bust`): el mensaje encuentra su campo sin una tabla de equivalencias, venga de donde venga.

- **Una medida vacía se omite**, y cualquier otro texto pasa por `Number`. Con `abc` da `NaN`, que el esquema ya rechaza con su mensaje. No se filtra nada más: sería una regla propia de la web.
- **Medidas e importes usan `type="text"` con `inputMode="decimal"`**. Con `type="number"`, el navegador entrega un texto vacío cuando lo escrito no es un número, y la medida se perdería sin aviso.
- **La fecha usa `type="date"`**, que ya entrega `YYYY-MM-DD`.
- **`MEASUREMENT_LABELS`** es un `Record<keyof Measurements, string>`: si se agrega una medida y falta su texto, no compila. El orden es el de `MEASUREMENTS`, exportada como `ORDER_STATUSES`.

*Alternativa:* una librería de formularios. Es una dependencia nueva y el patrón del login ya alcanza.

### 4. Un solo camino para los errores

`OrderForm` guarda en su estado los `errors` de los campos y el `failure` del último envío. Los dos orígenes de `errors` llaman a la misma función, `showErrors(form, errors)`, que los escribe con `flushSync` y enfoca el primer `[aria-invalid=true]`:

| Origen | Errores |
| --- | --- |
| `safeParse` falla | `toFieldErrors(result.error)` |
| La API responde 400 | `errors` de la respuesta |

`ApiError` suma `body`: el error tal como lo envió la API, con sus `errors`. Si no hubo una respuesta con el formato único, `body` no existe. La decisión 7 se apoya en esa diferencia.

Si `showErrors` no encuentra ningún campo que enfocar, el error no es de un campo visible y se muestra un aviso. Sus enlaces se abren en otra pestaña, para no salir del formulario:

| Fallo | Texto del aviso | Enlace |
| --- | --- | --- |
| Sesión vencida | El de la API | «Iniciar sesión en otra pestaña», a `/login` |
| Creación sin confirmar | «No pudimos confirmar si el pedido se creó. Búscalo en tus pedidos antes de guardar otra vez» | «Buscar el pedido en otra pestaña», a `/pedidos?q=<cliente>` |
| Cualquier otro | El de `ApiError` | — |

Al aparecer, el aviso se desplaza a la vista sin mover el foco. Está junto al botón, y quien envía con Enter desde un campo de arriba no lo vería: podría guardar dos veces.

`toSaveFailure(error)`, en `application/`, traduce `ApiError` a `{ message, fieldErrors, needsLogin, isUnconfirmed }`, porque `ui` no puede importar esa clase.

**¿Cuándo llega un 400 si el esquema es el mismo?** Cuando la pestaña quedó abierta con una versión anterior de la web. En las pruebas lo responde MSW.

### 5. Importes y saldo

- **`centsToSoles(35050)` da `"350.50"`**, siempre con dos decimales. Separa las cifras del entero en vez de dividir, igual que `solesToCents`. Su prueba comprueba la ida y vuelta de todos los importes hasta 1000 soles.
- **`readBalanceCents(formData)`** valida cada importe con `orderSchema.shape.total` y `shape.deposit`, los convierte con `solesToCents` y resta. Devuelve `null` si alguno es inválido o si el resultado es negativo: un saldo negativo parecería correcto justo antes del error.
- **Los campos siguen sin controlar.** El `onChange` del formulario recalcula el saldo, el único dato de los campos que se guarda en el estado. Al editar empieza con `balanceCents` del pedido.
- **El saldo no es una región anunciada**: se leería con cada cifra. Es un texto junto al adelanto, y la ficha lo repite.

### 6. Guardar

`useSaveOrder(id?)` crea o edita según reciba un `id`. Su `onSuccess`:

1. Escribe el pedido de la respuesta en `["order", id]`: la ficha aparece completa, sin carga.
2. Vacía las consultas `["orders"]` con `resetQueries`, que además vuelve a pedir la que esté en pantalla. No se puede corregir la lista guardada, porque un cambio de fecha mueve el pedido de página.

*Alternativas:* con `invalidateQueries`, al volver se vería un instante el pedido anterior, sin ninguna marca de actualización. Con `removeQueries`, lo previsto al principio, el listado de quien pulsó «Cancelar» durante el envío no mostraría el pedido, o se quedaría en «Cargando pedidos…»: esa función no avisa a la pantalla que usa la consulta.

La navegación va en el `onSuccess` de `mutate`, que no se ejecuta si el formulario ya no está: quien pulsa «Cancelar» durante el envío no es llevado a la ficha.

### 7. Que un pedido no se cree dos veces

| Cuándo podría ocurrir | Qué lo evita |
| --- | --- |
| Doble clic o Enter repetido | El formulario se bloquea en el mismo clic |
| «Atrás» después de guardar | La ficha reemplaza al formulario en el historial (decisión 11) |
| Guardar otra vez porque no llegó la respuesta | El aviso pide buscar el pedido antes. Advierte, pero no lo impide |

**El bloqueo es una referencia** (`useRef`) que se activa antes de enviar y se libera solo si falla. Tras un éxito sigue activa, porque el formulario continúa en pantalla hasta que termina la navegación. El login usa `isPending`, que cambia un instante después: ahí un envío repetido no crea nada, y aquí duplicaría el pedido.

*Alternativa:* `disabled` en el botón. Llega tan tarde como `isPending` y quita el foco.

**Creación sin confirmar.** Si la petición falla sin una respuesta de la API, no se sabe si el pedido se creó. Con el mensaje general, «Inténtalo de nuevo», la propia web invitaría a duplicarlo.

- **Se reconoce porque `ApiError` no tiene `body`**: se cortó la conexión, la respuesta llegó a medias o contestó un proxy. No se decide por el `status`, porque un proxy también puede responder 500.
- **El enlace usa la búsqueda del listado**, filtrada por el cliente que se acaba de enviar: un vistazo basta para saber si el pedido ya está.
- **Solo al crear.** Repetir un `PUT` deja el mismo resultado, así que una edición muestra el mensaje de `ApiError`.

*Alternativa, para más adelante:* que la API reconozca el reintento. El formulario generaría un identificador al abrirse y la API lo usaría como `id` del pedido, que ya es un UUID único: no hace falta una migración. Es la solución completa, pero cambia el contrato de `POST /api/orders`.

### 8. Sesión vencida al guardar

Un 401 al guardar muestra el aviso de la API con un enlace a `/login` en otra pestaña. La cookie es la misma, así que después basta con volver y guardar. No se agrega `MutationCache`.

*Alternativa:* terminar la sesión desde `MutationCache`, como anotó el cambio anterior. `ProtectedPage` llevaría al login y se perderían hasta 16 campos escritos, justo lo que este cambio debe evitar. Las consultas siguen igual: su 401 lleva al login.

*Para más adelante:* que la sesión se renueve con el uso. Un refresh token no aplica, porque la API no entrega tokens: la cookie identifica una sesión guardada en la base. Lo equivalente son dos cambios en la API: `rolling: true` en `session.ts`, que renueva la cookie, y quitar `disableTouch` de `session-store.ts`, que renueva la fila. La sesión vencería tras 7 días sin uso, y no a los 7 de iniciarla, que fue un supuesto de `base-datos-y-login`. A cambio, una sesión que se usa no vence nunca y cada petición escribe en la base. El aviso seguiría haciendo falta para un formulario que quedó abierto.

### 9. Editar siempre desde datos recién consultados

El `PUT` reemplaza el pedido completo, y los campos no se actualizan después de aparecer. Con datos viejos de la memoria, guardar desharía sin aviso un cambio hecho en otra pestaña.

`useOrder(id)` usa la clave `["order", id]`, separada de `["orders", …]` para que borrar los listados no la afecte. Cada página decide en este orden:

| Edición | Ficha | Se muestra |
| --- | --- | --- |
| La consulta está en curso | — | Carga |
| Respondió 404 | Respondió 404 | «No encontramos el pedido» |
| Falló | — | Error |
| Hay pedido | Hay pedido | Formulario o ficha |
| — | Falló | Error |
| — | El resto | Carga |

- **La edición desactiva `refetchOnWindowFocus`.** Así la única consulta en curso es la inicial o la de «Reintentar», y volver a la pestaña no reemplaza el formulario por la carga ni, con un 401, por el login.
- **La ficha prefiere los datos al error**: si falla una actualización en segundo plano, sigue mostrando el pedido.
- **`OrderFallback`** reúne carga, error e inexistente para las dos páginas. La carga no lleva título: al llegar la respuesta aparece uno nuevo y recibe el foco, también después de «Reintentar».

### 10. Volver con los filtros

Los enlaces del listado llevan su dirección en el estado del historial, `state={{ from: "/pedidos?status=READY&page=2" }}`, y la ficha y el formulario la pasan al siguiente enlace. «Volver» y «Cancelar» la leen con `readReturnPath`, que ya devuelve `/pedidos` si falta o no es una ruta interna.

*Alternativas:* `navigate(-1)` falla si se llegó desde un enlace directo o después de editar. Repetir los filtros en la URL de la ficha pondría la búsqueda, con el nombre de un cliente, en otra dirección que se comparte.

### 11. Ir a la ficha con un aviso

Se navega con `replace` y `state={{ from, notice }}`. Con `replace`, «Atrás» no vuelve a un formulario que se podría enviar otra vez.

- **El aviso lo muestra `ProtectedPage`**, en una región `aria-live="polite"` que existe siempre. Si la ficha montara la región ya con su texto, no siempre se anunciaría. El foco va al título y el aviso se lee después.
- **Solo se muestra si `useNavigationType()` no es `POP`**: al recargar o usar el historial, no se repite. No hace falta un `useEffect` que limpie el estado.
- **`readNotice(state)`** comprueba el tipo, igual que `readReturnPath`.
- **Sin `role="status"`**: el listado y los formularios ya tienen el suyo, y serían dos regiones con el mismo rol.

### 12. Campos y accesibilidad

- **`FormField` acepta `multiline`** y usa entonces el átomo `TextArea`. La etiqueta, el error y su región se escriben una sola vez.
- **Medidas en un `<fieldset>`** con la leyenda «Medidas en centímetros (opcional)». Las notas también llevan «(opcional)»; el resto es obligatorio.
- **`autoComplete="off"`**: el navegador propondría los datos de quien usa el taller, y no los del cliente.
- **Orden**: cliente, teléfono, prenda, fecha, medidas, total, adelanto, saldo, notas. Es el mismo en la pantalla, al tabular y al buscar el primer error.

### 13. Pruebas

- Se prueba la aplicación completa con `renderApp`, como en el listado. MSW suma `POST /api/orders`, `GET` y `PUT /api/orders/:id`, que recuerdan lo guardado.
- **El punto 2 del núcleo tiene una prueba propia**: provoca el mismo error desde el formulario y desde un 400, y compara mensaje, asociación y foco. Los mensajes se comparan con su texto literal.
- **El doble envío se prueba también con dos eventos en el mismo instante**, el caso que `isPending` no cubre.
- **La creación sin confirmar se prueba con sus tres causas**: un fallo de red, un 502 sin cuerpo y un 201 a medias. El 500 con el formato de la API comprueba el caso contrario.

### 14. Reparto en dos grupos

El grupo 1 navega a `/pedidos/:id` antes de que exista la ficha. Deja ahí una `OrderPage` provisional, solo con el título «Pedido», para comprobar la dirección, el foco y el aviso. El grupo 2 la completa.

## Risks / Trade-offs

- [Guardar otra vez sin buscar el pedido lo duplica, si la primera petición sí llegó] → El aviso lo advierte. El duplicado se ve en el listado, pero la web no permite eliminarlo hasta el cambio que agregue esa función.
- [Sin conexión desde antes de enviar, el aviso también pide buscar un pedido que nunca salió] → `fetch` falla igual en los dos casos. Es preferible una búsqueda de más que un pedido repetido.
- [Dos personas editan el mismo pedido: gana la última] → Consultar al abrir reduce el margen, pero no lo elimina.
- [Una coma decimal, `68,5`, da «Ingresa una medida entre 1 y 300 cm», que no explica el problema] → El mensaje es del esquema compartido y cambiarlo afecta a la API. En Perú el decimal es el punto. Se revisa si confunde al probar.
- [Abrir la edición desde la ficha muestra la carga un instante, aunque el pedido esté en memoria] → Es el costo de no editar datos viejos.
- [Después de editar, el primer «Atrás» muestra la misma ficha] → El historial tiene la ficha de antes y la que reemplazó al formulario. «Volver» lleva directo al listado.
- [Los filtros se pierden si la ficha se abre en otra pestaña o si la sesión vence en ella] → «Volver» lleva entonces a `/pedidos` sin filtros.
- [«Cancelar» durante un envío no lo detiene] → El pedido se guarda y el listado lo muestra.
- [jsdom no aplica estilos ni abre otra pestaña] → Las pruebas comprueban el destino de cada enlace. Foco visible, 320 píxeles y el regreso desde la otra pestaña se revisan en un navegador real.
