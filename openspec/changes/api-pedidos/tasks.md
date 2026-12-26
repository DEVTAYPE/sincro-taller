# Tasks

Al terminar cada grupo, detenerse para que Desarrollador (taypedev) revise el diff y haga el commit. Todo servidor que se abra para comprobar se cierra, y se confirma que el puerto quedó libre.

Las pruebas necesitan PostgreSQL: `docker compose up -d db`. En cada grupo se escriben primero y se comprueba que fallan por lo que falta, no por un error de la propia prueba.

## 1. Esquemas

- [x] 1.1 Declarar `vitest` en `packages/schemas` con la misma versión que la API, agregar el script `test` y separar `tsconfig.build.json` para que las pruebas no se compilen en `dist` (design.md, decisión 12). Verificar que `npm install` no descarga paquetes nuevos y que `npm run build` no deja archivos `.test` en `packages/schemas/dist`
- [x] 1.2 Repartir `index.ts` en `health.ts`, `auth.ts` y `error.ts`, sin cambiar esquemas ni mensajes, y reexportarlos. Verificar que `typecheck` y las pruebas de la API pasan sin tocar sus imports
- [x] 1.3 Escribir las pruebas de `solesToCents` y `orderSchema`: conversión exacta, formatos y límites de los importes, adelanto mayor que el total (también con otro campo inválido), fechas, medidas, teléfono, notas, espacios, carácter nulo y cada mensaje de la decisión 4 con su texto literal. Verificar que fallan porque el esquema no existe
- [x] 1.4 Escribir las pruebas de `orderQuerySchema` (valores válidos, ausentes, inválidos y repetidos, y uno inválido junto a otro válido) y de `statusChangeSchema`. Verificar que fallan porque los esquemas no existen
- [x] 1.5 Implementar `money.ts` y `order.ts` con los esquemas, tipos y `ORDER_STATUSES` de la decisión 1. Verificar que pasan las pruebas de 1.3 y 1.4
- [x] 1.6 Agregar al glosario de `CLAUDE.md` `total` y `deposit`, en soles y como texto. Verificar que la fila de los importes en céntimos no cambia y que ningún término queda con dos traducciones
- [x] 1.7 Verificar que `npm run build`, `typecheck`, `lint` y `test` terminan con código 0 desde la raíz en PowerShell

## 2. CRUD y listado

- [x] 2.1 Preparar las ayudas de prueba: `createAppWithDatabase` recibe un objeto de opciones con `cookie`, y `logInWorkshop` crea un taller y devuelve su `userId` y un agente con sesión. Verificar que las pruebas de autenticación siguen pasando
- [x] 2.2 Escribir las pruebas de validación en `POST` y `PUT /api/orders`: campos ausentes, varios inválidos, adelanto mayor que el total y medida fuera de rango. Comparar con el texto literal y con los mensajes de `orderSchema`, y comprobar que la base no cambia. Verificar que fallan porque la ruta no existe
- [x] 2.3 Escribir las pruebas de crear, consultar, editar y eliminar: cuerpo exacto conforme a `orderResponseSchema`, campos ignorados, céntimos guardados, `PUT` sin cambio de estado ni token, y la misma fecha con el proceso en Lima y en Kiritimati. Verificar que fallan porque la ruta no existe
- [x] 2.4 Escribir las pruebas de acceso: 401 sin sesión en cada ruta, y dos talleres donde consultar, editar y eliminar el pedido del otro responde 404 con el mismo cuerpo que uno inexistente o con id inválido, sin modificarlo. Verificar que fallan porque la ruta no existe
- [x] 2.5 Escribir las pruebas del listado: 25 pedidos con la misma fecha en tres páginas sin repetir ni omitir, orden por fecha, filtros por separado y combinados, mayúsculas, `%` y `_` literales, parámetros inválidos, página posterior a la última, sin resultados y solo pedidos propios. Verificar que fallan porque la ruta no existe
- [x] 2.6 Implementar `domain/order.ts`, `OrderNotFoundError`, el port `order-repository.ts`, `order-service.ts` y `prisma-order-repository.ts` con los métodos que usa este grupo (decisión 7). Verificar que `typecheck` y `lint` pasan, y que `lint` falla si por un momento una consulta deja de usar `userId`
- [x] 2.7 Implementar `order-controller.ts` y `order-routes.ts`, con `requireAuth` en todo el enrutador y `router.param("id")`. Traducir el error en `error-handler.ts` y conectar el repositorio en `createApp`, `server.ts` y las ayudas de prueba. Verificar que pasan las pruebas de 2.2 a 2.5
- [x] 2.8 Verificar con peticiones reales y un taller de la semilla: listar con filtros, crear, editar, consultar y eliminar un pedido. Comprobar que los 15 pedidos de Taller Rosa se listan y que al final la base queda como al inicio
- [x] 2.9 Agregar `DELETE /api/orders/:id` a las rutas del diagrama de arquitectura, editando solo el texto y su alto. Verificar que el archivo es JSON válido, que el diff no cambia nada más y que el texto cabe en su caja
- [x] 2.10 Verificar que `npm run build`, `typecheck`, `lint` y `test` terminan con código 0 desde la raíz en PowerShell

## 3. Estado, fallo simulado y seguimiento

- [x] 3.1 Escribir las pruebas del `PATCH`: recorrido completo, saltar, retroceder, repetir y pedido entregado con 409, estado inválido con 400, sin sesión con 401 y pedido de otro taller con 404, sin cambios en la base en los casos de error. Verificar que fallan porque la ruta no existe
- [x] 3.2 Escribir la prueba de dos `PATCH` simultáneos con la fila bloqueada (decisión 8): una respuesta 200, una 409 y un solo avance. Verificar que falla porque la ruta no existe
- [x] 3.3 Implementar `previousStatus`, `advanceStatus`, `StatusChangeNotAllowedError`, el caso de uso y la ruta. Verificar que pasan 3.1 y 3.2, y que 3.2 falla si por un momento se quita el estado de origen de la condición
- [x] 3.4 Escribir las pruebas del fallo simulado: 500 con el cuerpo genérico y la fila idéntica, también `updatedAt`; reintento sin encabezado; encabezado en un `PUT` o con valor `0`; y encabezado ignorado sin permiso. Agregar a `config.test.ts` los valores de `ALLOW_SIMULATED_FAILURE`. Verificar que fallan las que dependen del fallo simulado
- [x] 3.5 Implementar `simulate-failure.ts` y la opción en `readConfig`, `createApp`, `server.ts` y las ayudas de prueba, y documentar la variable en `apps/api/.env.example`. Verificar que pasan las pruebas de 3.4
- [x] 3.6 Escribir las pruebas del seguimiento: los cuatro campos exactos sin sesión ni cookie, estado actualizado, 404 con token inexistente, texto cualquiera, `id` de un pedido y pedido eliminado, y ruta de solo lectura. Verificar que fallan porque la ruta no existe
- [x] 3.7 Implementar `isTrackingToken`, `findByTrackingToken`, `InvalidTrackingLinkError`, el caso de uso y `tracking-routes.ts`. Verificar que pasan las pruebas de 3.6
- [x] 3.8 Agregar el código 409 a los dos textos de errores del diagrama de arquitectura, con las mismas comprobaciones de 2.9
- [x] 3.9 Verificar con peticiones reales y un taller de la semilla: avance, 409, seguimiento sin cookie, y fallo simulado con la variable activada solo para ese proceso y sin ella. Comprobar que al final la base queda como al inicio
- [x] 3.10 Comprobación final desde una instalación limpia: `npm ci`, `build`, `typecheck`, `lint` y `test` terminan con código 0 en PowerShell. Verificar que la base de desarrollo conserva sus datos y que el puerto 3000 quedó libre

## Workflow follow-up

- Desarrollador (taypedev) agrega `ALLOW_SIMULATED_FAILURE=true` a `apps/api/.env` cuando quiera probar la reversión desde la web.
- Antes de archivar, revisar el cambio con el agente `revisor-nucleo`.
- Archivar el cambio cuando Desarrollador (taypedev) lo apruebe.
