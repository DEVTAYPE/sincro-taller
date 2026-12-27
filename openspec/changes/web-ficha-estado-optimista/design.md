# Design

## Context

Motivación en proposal.md; comportamiento en `specs/`. Condicionan el diseño:

- `PATCH /api/orders/:id/status` recibe el estado de destino, no «avanzar». Repetir una petición nunca salta un estado: la segunda responde 409.
- El 409 trae un mensaje general, «El pedido no puede pasar a ese estado», y no dice en qué estado está el pedido.
- La ficha usa la consulta `["order", id]` y los listados, `["orders", { status, q, page }]`. Nunca están a la vista al mismo tiempo.
- `checkWorkshop` ya comprueba el taller antes de guardar. Su decisión 18, en `web-formulario-pedido`, pide usarla también aquí.
- Un 401 en una consulta lleva al login desde `query-client.ts`; en un cambio, no.
- `ui` no puede importar `ApiError`: los hooks traducen los fallos.
- `ProtectedPage` envuelve todas las páginas del taller y ya tiene una región `aria-live` para el aviso que llega en el estado del historial.

Antes de escribir este plan se probaron, fuera del repositorio, los puntos dudosos con las versiones instaladas (React 19.3.1, React Router 8.5.5, TanStack Query 5.108.9, jsdom 31.3.0):

| Duda | Resultado |
| --- | --- |
| ¿Basta `isPending` para evitar un doble clic? | No. Dos clics en el mismo instante hicieron 2 peticiones; con `queryClient.isMutating`, 1 |
| ¿Sigue el bloqueo al salir de la ficha y volver? | Con `isMutating`, sí: el cambio vive en la memoria de TanStack Query y no en el componente |
| ¿Cuándo aparece el error si `onSettled` devuelve la consulta? | Cuando la consulta termina: el estado real, el aviso y el desbloqueo llegan juntos |
| ¿Se puede mover el foco justo antes de que el botón desaparezca? | Sí, en la función de limpieza de su `ref`. Si el foco está en otro control, no se mueve |
| ¿Tapa el estado optimista una consulta que empieza durante el cambio? | Sí, hasta que el cambio termina (ver riesgos) |
| ¿Se consulta otra vez un pedido eliminado si se quita de la memoria antes de navegar? | No, y volver a su dirección muestra la carga y luego el 404. Sin quitarlo, se ven otra vez sus datos |
| ¿Tiene jsdom `showModal` y `close`? | No. Una prueba necesita un reemplazo, y el diálogo real se comprueba en un navegador |

## Goals / Non-Goals

**Goals:**

- Que la pantalla nunca termine en un estado distinto del que tiene la API, pase lo que pase con la respuesta.
- Que un aviso no afirme algo que la web no sabe.
- Que el foco nunca quede en un control que ya no existe.

**Non-Goals:**

- Deshacer un cambio de estado o saltar estados: la API solo permite avanzar.
- Reintentar solo o guardar cambios sin conexión para enviarlos después.
- Guardar un historial de avisos: solo se ve el del último cambio que falló.

## Decisions

### 1. Nombres y archivos

| En la solicitud | En el código |
| --- | --- |
| Avanzar al siguiente estado | `AdvanceStatus`, `useAdvanceStatus`, `advanceStatus`, como en la API |
| Eliminar | `DeleteOrder`, `useDeleteOrder`, `deleteOrder` |
| Copiar el enlace | `CopyTrackingLink` |
| `VITE_MODO_PRUEBA`, `X-Simular-Fallo` | `VITE_TEST_MODE`, `X-Simulate-Failure` |

```
README.md                                   nuevo
apps/web/
  .env.example                              nuevo
  src/
    domain/          order-status.ts *      + nextStatus y el texto del aviso
                     order-list-update.ts   el estado nuevo en un listado guardado
                     notice.ts *            + el tipo del aviso de un fallo
    infrastructure/  orders-api.ts *        + advanceStatus y deleteOrder
    application/     use-advance-status.ts  use-delete-order.ts
                     use-workshop-check.ts * + waitForWorkshop, que ya usaba por dentro use-save-order.ts *
    ui/atoms/        button.tsx *           + variante "danger"
                     page-title.tsx *       acepta ref
    ui/organisms/    advance-status.tsx     delete-order.tsx   copy-tracking-link.tsx
                     order-sheet.tsx *      anuncia el estado
    ui/templates/    page-layout.tsx *      pasa la ref del título
    ui/pages/        order-page.tsx *       protected-page.tsx *
    testing/         server.ts *  hold.ts *  mock-saves.ts *  setup.ts *
```

`*` ya existe y se modifica.

### 2. El cambio optimista

`useAdvanceStatus(id)` sigue los cinco pasos de la guía de TanStack Query:

| Momento | Qué hace |
| --- | --- |
| `onMutate` | Cancela las consultas del pedido y de los listados, guarda una copia de todas y escribe el estado nuevo |
| `mutationFn` | Comprueba el taller y envía el `PATCH` con el estado de destino |
| `onError` | Restaura las copias |
| `onSettled` | Marca los listados para actualizarse, **espera** la consulta del pedido y entrega el aviso, si corresponde |

- **Cancelar importa**: una consulta que salió antes del clic trae el estado anterior y, al llegar después, taparía el nuevo.
- **`onSettled` espera la consulta del pedido**, así que el cambio sigue en curso hasta que llega. Con un 409 es la única forma de saber el estado real, y mientras tanto el botón debe seguir bloqueado. El aviso aparece al mismo tiempo que ese estado. Se consulta con `refetchType: "all"`: si ya se salió de la ficha, la consulta no está en uso y por defecto no se repetiría.
- **Siempre se revierte primero**, también con un 409. Durante esa consulta se ve un instante el estado anterior. No revertir evitaría ese paso, pero si la consulta falla quedaría en pantalla un estado que nadie confirmó.
- **Solo se restaura lo que sigue en memoria**: `setQueryData(key, (current) => current && copy)`. Si se cerró la sesión durante el cambio, la memoria ya está vacía, y restaurar sin esa condición devolvería los pedidos de un taller justo antes de que entre otro.

*Alternativas:*

- Mostrar el estado de `variables` mientras el cambio está en curso, sin tocar la memoria. Es menos código y resiste mejor a otras consultas, pero el listado no se enteraría, y la solicitud pide actualizarlo.
- Escribir en la memoria la respuesta del `PATCH` en vez de consultar otra vez. Ahorra una petición, pero no sirve para el 409 ni para una respuesta perdida, y habría dos caminos.

### 3. Los listados guardados

Se corrige cada listado que esté en memoria, con una función pura que recibe la lista y su filtro de estado:

| Listado | Cambio |
| --- | --- |
| Sin filtro de estado | El pedido cambia de estado en su lugar: el orden es por fecha y no depende del estado |
| Filtrado por el estado anterior | El pedido sale, y `total` baja en uno |
| Filtrado por el estado nuevo | Sin cambios: no se sabe en qué posición entra |

Al terminar se marcan con `invalidateQueries`: al volver, la lista corregida se ve de inmediato y se actualiza detrás. Quitar el pedido del listado filtrado importa porque es el recorrido habitual: filtrar «Pendiente», abrir, avanzar y volver.

*Alternativa:* `resetQueries`, como al guardar el formulario. Allí la fecha puede mover el pedido de página y no hay forma de corregir la lista. Aquí sí la hay, y vaciarla mostraría una carga innecesaria. Al eliminar sí se usa: los pedidos siguientes cambian de página.

### 4. Un cambio a la vez

El cambio lleva la clave `["advance-status", id]`. `queryClient.isMutating` decide si se envía y `useIsMutating` pinta el botón con `aria-disabled`, que conserva el foco. `useDeleteOrder` usa la misma idea con su propia clave.

*Alternativa:* la referencia (`useRef`) del formulario. Evita el doble clic, pero se pierde al salir de la ficha: al volver, el botón permitiría un segundo cambio sobre un estado sin confirmar.

### 5. Qué dice el aviso

Una función de `domain/` arma el texto con el nombre del cliente, comparando el estado pedido con el que devuelve la consulta posterior:

| Fallo | Estado después de consultar | Aviso |
| --- | --- | --- |
| 409 | Otro | «El pedido de Lucía Fernández ya había cambiado. Su estado actual es En prueba» |
| 409 | El de antes: la consulta falló | «El pedido de Lucía Fernández ya había cambiado, pero no pudimos consultar su estado actual. Inténtalo de nuevo» |
| Cualquier otro | El de antes | «No pudimos pasar el pedido de Lucía Fernández a En corte.» y el mensaje de `ApiError` |
| Cualquier otro | Otro | Ninguno: el cambio sí se guardó y solo se perdió la respuesta |

- **La segunda fila se puede reconocer** porque, después de un 409, el estado real nunca es el de antes: los estados no retroceden.
- **Invitar a reintentar es seguro**, también sin conexión: el `PATCH` lleva el destino, y repetirlo no salta un estado. Por eso no hace falta el aviso de «sin confirmar» que tiene la creación.
- **401 y 404 no tienen un caso propio.** La consulta de `onSettled` recibe el mismo código, y las pantallas que ya existen lo resuelven: el login y «No encontramos el pedido».

**Dónde se ve.** `ProtectedPage` guarda el aviso y lo muestra en su región `aria-live="polite"`, encima del título. Se lo pasa a las páginas como contexto del `Outlet`, y `useAdvanceStatus` lo llama al terminar, aunque la ficha ya no esté: el aviso aparece donde esté el usuario.

- **Vive en el estado de `ProtectedPage`**, que se desmonta al pasar por el login. Así otro taller nunca lo ve, sin código que lo borre.
- **Se quita al cambiar de dirección y al pulsar otra vez el botón**, así que un fallo repetido se vuelve a anunciar. Un filtro del listado no lo quita.
- **Solo se desplaza a la vista en la ficha de ese pedido**, donde se acaba de pulsar el botón. En las demás páginas movería la lista o el formulario que se está usando.
- **`polite` y no `role="alert"`**: antes se anuncia la reversión del estado, y un aviso inmediato la cortaría.

*Alternativas:* un aviso junto al botón no sobrevive a la ficha. Leer el fallo de la memoria de TanStack Query con `useMutationState` sí, pero también sobrevive al login: habría que impedir que lo viera otro taller.

### 6. Foco y anuncios

- **El estado se anuncia** porque su valor en la ficha queda dentro de una región `aria-live="polite"`. Cubre con un solo elemento el avance, la reversión y la actualización. Al abrir la ficha llega ya con su texto, y no se anuncia.
- **El foco se mueve en la función de limpieza de la `ref`** del bloque que contiene el botón y la casilla. React la llama antes de quitarlo de la página, cuando todavía se sabe si el foco estaba dentro. Un solo mecanismo cubre el clic, el 409 y una actualización al volver a la pestaña.
- **El destino es el título**, como en las demás páginas. `PageTitle` acepta una `ref`, y `OrderPage` la comparte con `AdvanceStatus`.
- **Al fallar una entrega, el foco se queda en el título.** El botón vuelve a aparecer, pero moverlo otra vez interrumpiría la lectura del aviso.

*Alternativa:* un `useEffect` que enfoque el título cuando el pedido pasa a `DELIVERED`. Se ejecuta cuando el botón ya no está, y no distingue si el foco se perdió o si nunca estuvo ahí.

### 7. Modo prueba

La casilla aparece si `import.meta.env.VITE_TEST_MODE === "true"`, comparado con ese texto exacto como en la API. Se lee al mostrar el componente, y no al cargar el archivo, para que cada prueba pueda fijar su valor. Al compilar sin la variable, Vite deja la condición en falso.

- **Son dos permisos**: la web muestra la casilla y la API acepta el fallo. Que la API decida por su cuenta impide provocarlo en producción solo con enviar el encabezado.
- **La casilla queda como se dejó** después de un fallo: para demostrar el reintento se desmarca y se pulsa otra vez.
- **Vitest también lee `apps/web/.env`.** Las pruebas fijan la variable siempre, también para comprobar que la casilla no aparece: sin eso fallarían en el equipo que tenga activado el modo prueba.

### 8. Eliminar

`<dialog>` con `showModal()`: el navegador mantiene el foco dentro, cierra con Escape, impide usar el resto de la página y devuelve el foco al botón. Hacerlo a mano sería más código y una dependencia no hace falta.

- **Textos**: título «¿Eliminar este pedido?», descripción «Se eliminará el pedido de Lucía Fernández y su enlace de seguimiento dejará de funcionar. No se puede deshacer», y los botones «Cancelar» y «Sí, eliminar».
- **«Cancelar» va primero**: `showModal` enfoca el primer control, y un Enter repetido no debe eliminar.
- **Con la eliminación en curso**, «Cancelar» y Escape no hacen nada, porque cerrar parecería detenerla. Chrome permite cerrar con un segundo Escape a pesar de eso: el resultado se muestra igual, porque no depende del diálogo.
- **Si falla, el diálogo se cierra** y el aviso queda en la ficha, encima del botón. Con el diálogo abierto, el resto de la página no se anuncia, y si se cerró antes de la respuesta, un aviso dentro no se vería.
- **Después de un fallo se consulta otra vez el pedido.** Si ya no existe, porque otra pestaña lo eliminó o porque se perdió la respuesta, aparece «No encontramos el pedido».
- **Al terminar bien**, el hook quita el pedido de la memoria y vacía los listados. La navegación va en las opciones de `mutate`, con `replace` y el aviso en el estado del historial, igual que al guardar el formulario.

*Alternativa:* `window.confirm`. Es accesible y una sola línea, pero no permite mostrar la espera y el navegador decide los textos de los botones.

### 9. Copiar el enlace

`navigator.clipboard.writeText` con `window.location.origin` y `/seguimiento/<token>`. El token solo tiene letras, cifras, `-` y `_`: no hay que codificarlo.

- **El portapapeles solo existe con HTTPS o en `localhost`.** Al abrir la web desde un celular por la dirección IP del equipo, no está. Ese caso y el rechazo del navegador terminan en el mismo aviso, con la dirección para copiarla a mano.
- **El aviso va en una región `aria-live="polite"` que existe siempre**, y se vacía al pulsar: así copiar dos veces se anuncia dos veces.
- **Es la única operación que no pasa por `application/`**: no hay petición ni datos que compartir.

### 10. Disposición

De arriba abajo: título, bloque del estado, «Editar pedido», «Copiar enlace de seguimiento», «Volver a los pedidos», datos y, al final, «Eliminar pedido». «Pasar a…» queda como único botón principal, y eliminar, lejos de lo que se usa a diario.

### 11. Pruebas

- **Primero la prueba**, con la aplicación completa y la respuesta retenida con `hold`: el estado nuevo se comprueba con la petición detenida, no con una espera de tiempo.
- **MSW suma `PATCH` y `DELETE`** con las reglas de la API: 409 si el destino no es el siguiente, 500 con el encabezado y 404 si no existe.
- **`showModal` y `close` se reemplazan en `setup.ts`**, solo con lo que la web usa: abrir, cerrar, primer foco y su regreso. Demuestran que la web los llama bien, no que el navegador los cumpla.
- **En un navegador real** se comprueban el diálogo, el portapapeles, los 320 píxeles y lo que Chrome entrega a los lectores de pantalla.

## Risks / Trade-offs

- [Si se bajó en otra página, el aviso de un cambio anterior queda fuera de la vista] → Se anuncia igual, y desplazar la página interrumpiría lo que se está haciendo.
- [Si fallan dos cambios de pedidos distintos, se ve solo el último] → El listado muestra el estado real de los dos.
- [Volver al listado, o a la pestaña, con el cambio en curso inicia una consulta que puede traer el estado anterior] → Se ve hasta que el cambio termina, y la consulta final lo corrige. El botón sigue bloqueado.
- [Con un 409 se ve un instante el estado anterior] → Dura una consulta, sin poder pulsar el botón (decisión 2).
- [El aviso espera a la consulta posterior] → Si esa consulta tarda, el estado se revierte antes de que se explique por qué. A cambio, el aviso nunca contradice al estado.
- [Cada cambio hace tres peticiones: taller, `PATCH` y pedido] → Son cortas, y la pantalla no espera a ninguna.
- [Otro taller puede entrar entre la comprobación y el envío] → El mismo riesgo aceptado al guardar. La API responde 404, porque el pedido no es suyo.
- [«Atrás» después de eliminar puede llevar a una dirección del pedido eliminado] → Muestra «No encontramos el pedido», con un enlace al listado.
- [`VITE_TEST_MODE=true` en producción mostraría la casilla] → Sin `ALLOW_SIMULATED_FAILURE` en la API no provoca nada, y las dos vienen desactivadas.
