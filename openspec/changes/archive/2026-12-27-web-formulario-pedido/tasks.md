# Tasks

Al terminar cada grupo, detenerse para que Desarrollador (taypedev) revise el diff y haga el commit. Todo servidor que se abra para comprobar se cierra, y se confirma que los puertos 3000 y 5173 quedaron libres.

En cada grupo las pruebas se escriben primero, y se comprueba que fallan por lo que falta y no por un error de la propia prueba. Las de la web no necesitan base de datos; `npm test` desde la raíz sí, por la API: `docker compose up -d db`.

## 1. Formulario y creación

- [x] 1.1 Exportar `MEASUREMENTS` desde `packages/schemas`. Escribir las pruebas de `domain/` y después `order-form.ts`, `measurements.ts` y `notice.ts` (design.md, decisiones 3, 5 y 11): medidas vacías omitidas, `68.5` como número, `abc` rechazado con el mensaje del esquema en `measurements.bust`, saldo con importes válidos, ausentes, inválidos y adelanto mayor, y aviso ausente o que no es texto. Verificar que pasan y que en `apps/web` no hay ningún mensaje ni expresión regular del pedido
- [x] 1.2 Escribir en `api-client.test.ts` la prueba de que `ApiError` conserva el cuerpo de un error de la API, con sus `errors`, y de que no lo tiene sin conexión, con un error sin el formato único ni con un 2xx que no se puede leer (decisiones 4 y 7). Verificar que falla, implementarlo y verificar que pasa sin cambiar las pruebas existentes
- [x] 1.3 Agregar `POST /api/orders` a `testing/server.ts` y permitir errores por campo en `errorResponse`. Mover `errorOf` de `login-page.test.tsx` a `testing/error-of.ts`. Verificar que las pruebas del login siguen pasando
- [x] 1.4 Escribir primero las pruebas del punto 2 del núcleo: formulario vacío con sus seis mensajes literales y sin petición, medida inválida, adelanto mayor junto a otro error, corrección, 400 de la API en `customerPhone` y en `measurements.bust`, 400 sin campo visible, y el mismo error provocado desde el formulario y desde la API con igual mensaje, asociación y foco. Verificar que fallan porque la página no existe
- [x] 1.5 Escribir las pruebas de creación: pedido completo con el cuerpo exacto que recibe la API, sin medidas ni notas, foco en el primer error de los dos orígenes, saldo al escribir, uso solo con teclado y Enter dentro de las notas. Verificar que fallan porque la página no existe
- [x] 1.6 Escribir las pruebas de envío y fallo: 500 que conserva todos los campos y permite enviar otra vez; creación sin confirmar por la conexión cortada, un 502 sin cuerpo y un 201 a medias, con su enlace al listado filtrado por el cliente; 401 con su enlace y segundo envío correcto; doble clic, Enter repetido y dos envíos en el mismo instante, con una sola petición. Verificar que fallan porque la página no existe
- [x] 1.7 Escribir las pruebas de lo que sigue a guardar: `/pedidos/:id` con el foco en el título y «Pedido creado», aviso ausente al recargar, «Atrás» al listado, listado sin datos anteriores, «Nuevo pedido» desde un listado vacío y «Cancelar» con los filtros. Verificar que fallan porque la página no existe
- [x] 1.8 Implementar `createOrder` en `orders-api.ts` y `useSaveOrder` con `toSaveFailure` (decisiones 4 y 6 a 8). Verificar que `typecheck` y `lint` pasan
- [x] 1.9 Implementar `TextArea`, `multiline` en `FormField`, `OrderForm`, `NewOrderPage`, la región del aviso en `ProtectedPage`, el enlace «Nuevo pedido» y la `OrderPage` provisional (decisiones 4 a 8, 10 a 12 y 14). Verificar que pasan las pruebas de 1.4 a 1.7, y que la de los dos envíos en el mismo instante falla si por un momento se usa `isPending` en vez de la referencia
- [x] 1.10 Agregar los estilos del formulario y del aviso. Verificar en un navegador real, con la API y un taller de la semilla: creación solo con teclado, foco visible, 320 píxeles y pantalla ancha; doble clic en «Crear pedido», con una sola petición en el panel de red; API apagada al guardar, con el aviso y la búsqueda del pedido en otra pestaña al encenderla; y sesión vencida, con inicio en otra pestaña y segundo envío correcto
- [x] 1.11 Agregar «aviso» (`notice`) al glosario de `CLAUDE.md`. Verificar que `npm run build`, `typecheck`, `lint` y `test` terminan con código 0 desde la raíz en PowerShell

## 2. Edición y ficha mínima

- [x] 2.1 Escribir la prueba de `centsToSoles` en `money.test.ts`: `35050` da `350.50`, `5` da `0.05`, `0` da `0.00`, el máximo, y la ida y vuelta con `solesToCents` de todos los importes hasta 1000 soles. Verificar que falla, implementarla sin dividir y verificar que pasa
- [x] 2.2 Agregar `GET` y `PUT /api/orders/:id` a `testing/server.ts`, con 404 para un pedido inexistente o de otro taller. Verificar que las pruebas existentes siguen pasando
- [x] 2.3 Escribir las pruebas de la ficha: todos los datos, sin medidas ni notas, carga, error con «Reintentar» y foco en el título, 404 sin «Reintentar», y datos visibles si falla una actualización al volver a la pestaña. Verificar que fallan porque la ficha es provisional
- [x] 2.4 Escribir las pruebas de los enlaces: del listado a la ficha con el foco en «Pedido de …», volver con los filtros, volver con los filtros después de editar y guardar, y volver desde una ficha abierta directamente. Verificar que fallan porque los enlaces no existen
- [x] 2.5 Escribir las pruebas de la edición: campos con los datos y los importes en soles, saldo inicial, cambio de un solo dato con el cuerpo exacto del `PUT`, medida borrada, carga, error con «Reintentar» también cuando el pedido ya estaba en memoria, 404, y datos nuevos si la memoria tenía una versión anterior. Verificar que fallan porque la página no existe
- [x] 2.6 Escribir las pruebas de guardar una edición: ficha con «Cambios guardados» y los datos nuevos sin carga ni datos anteriores, error 400 en su campo, 500, 404 y falta de conexión sin perder lo escrito, volver a la pestaña sin perder lo escrito, envío repetido y «Cancelar» sin guardar. Verificar que fallan porque la página no existe
- [x] 2.7 Implementar `fetchOrder` y `updateOrder` en `orders-api.ts`, `useOrder`, y en `useSaveOrder` la edición y la escritura del pedido en la memoria (decisiones 6 y 9). Verificar que `typecheck` y `lint` pasan
- [x] 2.8 Implementar `StatusBadge`, `OrderSheet`, `OrderFallback`, `OrderPage` y los enlaces del listado (decisiones 9 y 10). Verificar que pasan las pruebas de 2.3 y 2.4 que no necesitan la edición, y las del listado sin cambios
- [x] 2.9 Implementar `EditOrderPage` con el mismo `OrderForm`. Verificar que pasan todas las pruebas, y que la de la versión anterior falla si por un momento el formulario se muestra con la consulta en curso
- [x] 2.10 Agregar los estilos de la ficha. Verificar en un navegador real con Taller Rosa: listado con filtros, ficha, edición, guardar y volver con los mismos filtros, solo con teclado; recarga después de guardar, API apagada en la ficha y en la edición, 320 píxeles, pantalla ancha y un cliente de 100 caracteres sin espacios
- [x] 2.11 Agregar «ficha» (`OrderPage`, `OrderSheet`) al glosario de `CLAUDE.md`. Verificar que los diagramas 1 y 3 siguen describiendo lo construido, y corregir su texto si no
- [x] 2.12 Revisar las tres pantallas con el agente `revisor-a11y` y corregir lo que corresponda a este cambio. Verificar que no queda ningún hallazgo sin corregir o sin explicar en el resumen
- [x] 2.13 Comprobación final: `npm run build`, `typecheck`, `lint` y `test` terminan con código 0 desde la raíz en PowerShell. Verificar que en `apps/web` no hay `any`, `@ts-ignore` ni mensajes de validación, que `package.json` no ganó dependencias, que `apps/api` no cambió y que los puertos 3000 y 5173 quedaron libres

## 3. Accesibilidad

Corrige lo que encontró la revisión de los grupos 1 y 2 (design.md, decisiones 15 a 17).

- [x] 3.1 Escribir la prueba del nombre de cada página en la pestaña, también mientras carga un pedido, con un error y sin el nombre del cliente en la ficha. Verificar que falla porque ninguna página pone el suyo. Implementar `tabTitle` en `PageLayout` y `OrderFallback`, y el título de la sesión que no se pudo comprobar, y verificar que pasa
- [x] 3.2 Cambiar los mensajes esperados en las pruebas de `packages/schemas`, de la API y de la web, y agregar `(01) 234-5678`, `12,000.00` y `68,5`. Verificar que fallan solo por el texto. Cambiar los mensajes en `order.ts` y `auth.ts`, y verificar que pasan sin tocar ninguna regla
- [x] 3.3 Escribir las pruebas de los anuncios en el login, en el formulario de pedido y en la ficha: ninguno aparte al enviar con el botón, uno al enviar con Enter desde el campo inválido, otro si el error se repite, también si viene de la API, y el de la carga. Verificar que fallan por los que sobran y los que faltan. Implementarlo en `FormField`, `Loading` y los dos formularios, y verificar que pasan
- [x] 3.4 Marcar el error de un campo con una línea y cambiar el color del subrayado del título con foco. Verificar en un navegador real, con la API: el nombre de cada pestaña, lo que Chrome entrega a los lectores de pantalla en las cuatro situaciones de la decisión 17, los mensajes nuevos a 320 píxeles y el modo de contraste alto
- [x] 3.5 Anotar la corrección en `docs/IA-LOG.md`. Verificar que `npm run build`, `typecheck`, `lint` y `test` terminan con código 0 desde la raíz en PowerShell

## 4. Revisión final

Corrige cuatro hallazgos de `revisor-nucleo` (design.md, decisiones 3, 16 y 18).

- [x] 4.1 Escribir las pruebas del cambio de taller: al volver a la pestaña con un formulario, una ficha y un listado; al guardar una creación y una edición sin haber vuelto; con el mismo taller, con la sesión vencida y con la comprobación fallida. Verificar que fallan porque el pedido llega a la cuenta de otro taller o sus datos siguen a la vista. Implementar `use-workshop-check.ts` y usarlo en `ProtectedPage` y `useSaveOrder`, y verificar que pasan
- [x] 4.2 Escribir las pruebas de una fecha incompleta y del año `20266`, en el esquema y en el formulario, y cambiar el mensaje esperado de una fecha inválida. Verificar que fallan por el texto. Implementarlo en `order.ts` y en `OrderForm`, y verificar que pasan
- [x] 4.3 Cambiar el mensaje esperado del teléfono en las pruebas de `packages/schemas`, de la API y de la web, y agregar `900.000.004` y `01 - 2345678`. Verificar que fallan solo por el texto. Cambiarlo en `order.ts` y verificar que pasan
- [x] 4.4 Escribir las pruebas de una medida con solo espacios, `1e2` y `0x58`. Verificar que fallan. Implementarlo en `readOrderForm` y verificar que pasan
- [x] 4.5 Verificar en un navegador real, con la API: el cambio de taller en otra pestaña al volver y al guardar, sin pedidos en la cuenta equivocada; los mensajes de `31/02/2026`, del año `20266` y del teléfono, también a 320 píxeles. Verificar que `npm run build`, `typecheck`, `lint` y `test` terminan con código 0 desde la raíz en PowerShell

## Workflow follow-up

- Antes de archivar, revisar el cambio con el agente `revisor-nucleo`.
- Archivar el cambio cuando Desarrollador (taypedev) lo apruebe.
