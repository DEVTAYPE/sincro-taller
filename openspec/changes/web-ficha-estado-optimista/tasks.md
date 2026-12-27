# Tasks

Al terminar cada grupo, detenerse para que Desarrollador (taypedev) revise el diff y haga el commit. Todo servidor que se abra para comprobar se cierra, y se confirma que los puertos 3000 y 5173 quedaron libres.

En cada grupo las pruebas se escriben primero, y se comprueba que fallan por lo que falta y no por un error de la propia prueba. Las de la web no necesitan base de datos; `npm test` desde la raíz sí, por la API: `docker compose up -d db`.

## 1. Estado optimista

- [x] 1.1 Agregar `PATCH /api/orders/:id/status` a `testing/server.ts`, con 409, 404 y 500 con `X-Simulate-Failure: 1`, y permitir `patch` en `hold` (design.md, decisión 12). Verificar que las pruebas existentes siguen pasando
- [x] 1.2 Escribir en `ui/pages/order-status.test.tsx` las pruebas del avance con la respuesta retenida: estado y botón nuevos antes de que responda la API, cuerpo exacto del `PATCH`, consulta del pedido al terminar, consulta anterior que llega tarde, estado anunciado y uso solo con teclado. Verificar que fallan porque el botón no existe
- [x] 1.3 Escribir las pruebas de los fallos: 500 con reversión y aviso literal, sin conexión, reintento correcto y fallo repetido que se anuncia otra vez, respuesta perdida sin aviso, 401 con regreso a la ficha, 409 con otro estado, con el mismo destino y con la consulta fallida, y 404. Verificar que fallan porque el botón no existe
- [x] 1.4 Escribir las pruebas del bloqueo y del foco: doble clic, dos clics en el mismo instante, salir y volver durante el cambio, `aria-disabled` con el foco en el botón, entrega con el foco en el título, fallo al entregar, y entrega hecha en otra pestaña con el foco en «Editar pedido». Verificar que fallan porque el botón no existe
- [x] 1.5 Escribir las pruebas del listado al volver: sin filtro y con el filtro del estado anterior, sin carga ni datos anteriores; después de un fallo; y con el cambio todavía en curso. Agregar a `workshop-change.test.tsx` el avance con otro taller en la sesión y el cierre de sesión con un cambio en curso que falla, sin pedidos del anterior en la memoria. Verificar que fallan porque el botón no existe
- [x] 1.6 Escribir las pruebas del fallo después de salir de la ficha: aviso en el listado con el cliente y el estado real, 409 con su estado actual, formulario a medio escribir que conserva lo escrito y el foco, aviso que desaparece al cambiar de página, y ninguno después de pasar por el login. Verificar que fallan porque el botón no existe
- [x] 1.7 Escribir las pruebas de la casilla: encabezado con la casilla marcada, sin él al desmarcarla, y casilla ausente con `VITE_TEST_MODE` sin definir, `false` y `1`, siempre con el valor fijado por la prueba (decisión 7). Verificar que fallan porque la casilla no existe
- [x] 1.8 Escribir las pruebas de `domain/` y después `nextStatus`, el texto del aviso y `order-list-update.ts` (decisiones 3 y 5): los cinco estados, las cuatro filas de la tabla de avisos y los tres tipos de listado, también con un pedido que no está en la lista. Verificar que pasan
- [x] 1.9 Implementar `advanceStatus` en `orders-api.ts` y `useAdvanceStatus` (decisiones 2 y 4). Verificar que `typecheck` y `lint` pasan
- [x] 1.10 Implementar `AdvanceStatus`, el aviso en `ProtectedPage`, la `ref` de `PageTitle` y `PageLayout`, la región del estado en `OrderSheet` y la nueva disposición de `OrderPage` (decisiones 5, 6, 7 y 10). Verificar que pasan las pruebas de 1.2 a 1.7. Comprobar que falla la prueba correspondiente si por un momento se quita la cancelación de consultas, si se usa `isPending` para el bloqueo y si se restaura sin comprobar que la consulta sigue en memoria
- [x] 1.11 Crear `README.md` con el arranque en desarrollo y el modo prueba, que necesita `VITE_TEST_MODE` en `apps/web/.env` y `ALLOW_SIMULATED_FAILURE` en `apps/api/.env`, y crear `apps/web/.env.example`. Verificar que los comandos del README funcionan en PowerShell tal como están escritos
- [x] 1.12 Agregar los estilos. Verificar en un navegador real, con la API, un taller de la semilla y las dos variables activadas solo para esos procesos: ciclo completo con teclado, fallo simulado y reintento, fallo después de volver al listado, 409 con dos pestañas, red lenta, API apagada, foco al entregar, 320 píxeles, y lo que Chrome entrega a los lectores de pantalla al avanzar y al fallar
- [x] 1.13 Agregar «modo prueba» y «fallo simulado» al glosario de `CLAUDE.md`, y cambiar «Siguiente estado» por el texto del botón en el diagrama 3. Verificar que el diagrama es JSON válido y que `npm run build`, `typecheck`, `lint` y `test` terminan con código 0 desde la raíz en PowerShell

## 2. Eliminar y copiar el enlace

- [x] 2.1 Agregar `DELETE /api/orders/:id` a `testing/server.ts`, permitir `delete` en `hold` y reemplazar `showModal` y `close` en `setup.ts` (decisión 12). Verificar que las pruebas existentes siguen pasando
- [x] 2.2 Escribir en `ui/pages/order-deletion.test.tsx` las pruebas del diálogo: título, descripción con el cliente, foco en «Cancelar», y cancelar con el botón y con Escape, sin peticiones y con el foco de vuelta. Verificar que fallan porque el botón no existe
- [x] 2.3 Escribir las pruebas del resultado: respuesta retenida con «Eliminando…» y el pedido todavía visible, confirmación repetida con una sola petición, «Cancelar» y Escape sin efecto durante la espera, listado con sus filtros, «Pedido eliminado» y el foco en el título, sin el pedido en ningún momento, 500 con el aviso literal, sin conexión y 404. Agregar a `workshop-change.test.tsx` la eliminación con otro taller en la sesión. Verificar que fallan porque el botón no existe
- [x] 2.4 Escribir en `ui/pages/tracking-link.test.tsx` las pruebas de la copia: dirección completa en el portapapeles, «Enlace copiado» anunciado también la segunda vez, y dirección a la vista si el navegador la rechaza o no tiene portapapeles. Verificar que fallan porque el botón no existe
- [x] 2.5 Implementar `deleteOrder` en `orders-api.ts`, `useDeleteOrder` y `DeleteOrder`, con la variante `danger` del botón (decisiones 4 y 8). Verificar que pasan las pruebas de 2.2 y 2.3, y que al eliminar no se consulta otra vez el pedido
- [x] 2.6 Implementar `CopyTrackingLink` (decisión 9). Verificar que pasan las pruebas de 2.4
- [x] 2.7 Agregar los estilos del diálogo y de los avisos. Verificar en un navegador real, con la API: diálogo solo con teclado, Tab que no sale de él, Escape una y dos veces durante la espera, regreso del foco, API apagada al eliminar, enlace pegado en otra pestaña, copia desde la dirección IP del equipo, un cliente de 100 caracteres sin espacios a 320 píxeles, y lo que Chrome entrega a los lectores de pantalla al copiar dos veces y al fallar
- [x] 2.8 Actualizar el propósito de `openspec/specs/ficha-del-pedido/spec.md`, que hoy solo menciona consultar y editar. Verificar que `openspec validate --specs --strict` pasa y que `npm run build`, `typecheck`, `lint` y `test` terminan con código 0 desde la raíz en PowerShell

## 3. Correcciones de la revisión

Salen de `revisor-a11y` y `revisor-nucleo`. Se confirmaron en Chrome o con una prueba antes de agregarlas.

- [x] 3.1 Escribir las pruebas del estado: dos pulsaciones seguidas y Enter mantenido con la respuesta inmediata, edición del mismo pedido a medio escribir cuando el cambio termina bien y mal, edición guardada durante un cambio que falla, dos pedidos avanzando a la vez en el mismo listado, y un solo mensaje con un 404. Verificar que fallan por el defecto y no por la prueba
- [x] 3.2 Escribir las pruebas de la eliminación, la copia y el taller: salir y volver a la ficha durante la espera, listado después de una respuesta perdida, `closedby` durante la espera, copia fallida dos veces, dirección alcanzada y seleccionada con Tab, y regreso del primer taller después de avanzar y de eliminar. Verificar que fallan por el defecto y no por la prueba
- [x] 3.3 Escribir las dos pruebas que faltaban: el aviso se desplaza a la vista en la ficha, y un fallo solo de la comprobación del taller no envía el cambio ni la eliminación. Verificar que pasan, y que fallan si por un momento se quita lo que comprueban
- [x] 3.4 Ignorar las pulsaciones repetidas en `AdvanceStatus`, conservar el formulario en `EditOrderPage`, revertir solo el estado y omitir el aviso repetido en `useAdvanceStatus` (decisiones 2, 4, 5 y 11). Verificar que pasan las pruebas de 3.1
- [x] 3.5 Vaciar los cambios en curso al cambiar el taller, y corregir `useDeleteOrder`, `DeleteOrder` y `CopyTrackingLink`, con su nueva posición (decisiones 4, 8, 9 y 10). Verificar que pasan las pruebas de 3.2
- [x] 3.6 Agregar «Fallo» al glosario de `CLAUDE.md` y corregir los comentarios que quedaron desactualizados
- [x] 3.7 Verificar en un navegador real, con la API: doble clic, doble toque y Enter mantenido, edición abierta durante un cambio con red lenta, tres Escape durante la eliminación, dirección completa a la vista y seleccionada con Tab a 320 píxeles, y lo que Chrome entrega a los lectores de pantalla al fallar la copia dos veces
- [x] 3.8 Verificar que `openspec validate web-ficha-estado-optimista --strict` pasa y que `npm run build`, `typecheck`, `lint` y `test` terminan con código 0 desde la raíz en PowerShell

## 4. Correcciones de la segunda revisión

Salen de `revisor-nucleo` sobre el grupo 3. Se confirmaron con una prueba antes de agregarlas, salvo el Enter mantenido con un lector de pantalla, que no se pudo medir.

- [x] 4.1 Escribir las pruebas del estado: la ficha se entera de que el pedido no existe antes de que responda el cambio, se vuelve a la ficha y el cambio responde antes que su consulta, y una segunda pulsación a los 600 ms. Retener el listado en la prueba de los dos pedidos que avanzan a la vez. Verificar que las nuevas fallan por el defecto, y que la corregida falla si no se corrige un listado que cambió
- [x] 4.2 Escribir las pruebas del salto entre fichas: el aviso de la copia, el diálogo abierto y la eliminación en curso no pasan de un pedido a otro. Verificar que fallan por el defecto. Agregar la del salto entre dos ediciones, y verificar que falla si no se compara el pedido
- [x] 4.3 No revertir un pedido que ya no existe en `useAdvanceStatus`, y decidir en `ProtectedPage` si el aviso repite lo que dice la ficha (decisiones 2 y 5). Subir el límite entre pulsaciones a 700 ms (decisión 4). Verificar que pasan las pruebas de 4.1
- [x] 4.4 Montar de nuevo la ficha al pasar de un pedido a otro (decisión 10). Verificar que pasan las pruebas de 4.2
- [x] 4.5 Verificar en un navegador real, con la API: pedido eliminado en otra pestaña con red lenta, salto entre fichas con «Atrás» y dos avances con 600 y 800 ms de separación
- [x] 4.6 Verificar que `openspec validate web-ficha-estado-optimista --strict` pasa y que `npm run build`, `typecheck`, `lint` y `test` terminan con código 0 desde la raíz en PowerShell

## Workflow follow-up

- Anotar en `docs/IA-LOG.md` las correcciones que haga Desarrollador (taypedev) durante el cambio.
- Antes de archivar, revisar la ficha con el agente `revisor-a11y` y el cambio con `revisor-nucleo`.
- Archivar el cambio cuando Desarrollador (taypedev) lo apruebe.
