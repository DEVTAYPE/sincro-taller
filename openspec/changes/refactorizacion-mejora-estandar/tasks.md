# Tasks

Al terminar cada grupo, detenerse para que Desarrollador (taypedev) revise el diff y haga el commit. Todo servidor que se abra para comprobar se cierra, y se confirma que el puerto quedó libre.

Punto de partida: 32 pruebas en 5 archivos, todas correctas. Ningún grupo termina con menos.

## 1. Convenciones y archivos

- [x] 1.1 Anotar en `CLAUDE.md` el idioma, los nombres de archivo, el glosario y las capas de la API y de la web (design.md, decisiones 1 a 6), incluida la regla de `userId` obligatorio en el repositorio de pedidos. Crear `docs/IA-LOG.md` con las correcciones de Desarrollador (taypedev) que originan este cambio. Verificar que cada regla aparece una sola vez y que ninguna contradice a las que ya existían
- [x] 1.2 Mover los archivos de la API y de la web a su lugar según las tablas de la decisión 3, con `git mv` y sin tocar otra cosa que las rutas: imports, `.env.example` en la prueba de la semilla, `vitest.config.ts`, `tsconfig.build.json`, salida de Prisma, `.gitignore`, `eslint.config.js` y scripts. Borrar `apps/api/src/generado` y `apps/api/dist`. Verificar que `git diff -M --staged --stat` muestra los archivos como renombrados y que pasan las 32 pruebas
- [x] 1.3 Renombrar los scripts `generar`, `db:migrar` y `db:semilla` a `generate`, `db:migrate` y `db:seed` en la raíz y en la API, y actualizar `.env.example` y la preparación de las pruebas. Verificar que `npm run db:migrate` y `npm run db:seed` terminan con código 0 sin cambiar la base, y que los nombres anteriores solo aparecen en `openspec/`
- [x] 1.4 Agregar a `eslint.config.js` la regla propia de nombres de archivo. Verificar que `lint` falla con un archivo temporal `MalNombre.ts` y con uno dentro de una carpeta `malaCarpeta`, y que pasa al borrarlos
- [x] 1.5 Verificar que `npm run build`, `typecheck`, `lint` y `test` terminan con código 0 desde la raíz en PowerShell

## 2. Identificadores internos

- [x] 2.1 Pasar a inglés los nombres de esquemas y tipos de `packages/schemas`, sin tocar sus campos ni sus mensajes, y actualizar a quienes los usan. Verificar que `typecheck` pasa
- [x] 2.2 Pasar a inglés funciones, variables, tipos y constantes de la API, con los nombres de la decisión 2. Los que vienen del modelo de Prisma, los estados y las claves de las medidas esperan al grupo 4. Verificar que `typecheck` pasa
- [x] 2.3 Pasar a inglés los identificadores de las pruebas, sus ayudas y la semilla; las descripciones siguen en español. Verificar que pasan las 32 pruebas y que el diff no cambia ninguna ruta, campo ni mensaje esperado
- [x] 2.4 Pasar a inglés los identificadores de la web, incluida la clave de la consulta. Verificar que `typecheck` y `build` pasan
- [x] 2.5 Verificar que `npm run build`, `typecheck`, `lint` y `test` terminan con código 0 desde la raíz en PowerShell

## 3. Contrato HTTP

- [x] 3.1 Cambiar primero las pruebas al contrato nuevo: `/api/health` con `{ "status": "ok" }`, `workshopName`, `{ message, errors }` y la cookie `session`. Verificar que fallan, y que lo hacen por esos nombres
- [x] 3.2 Cambiar los campos en `packages/schemas`, la ruta de salud, las respuestas y la cookie en la API, y la consulta de salud en la web. Verificar que las pruebas de 3.1 pasan
- [x] 3.3 Verificar en el navegador que la página de salud muestra éxito con la API encendida y error con la API apagada
- [x] 3.4 Actualizar en `CLAUDE.md` el encabezado `X-Simulate-Failure`, y en los diagramas 1 y 3 las rutas de la API, sus parámetros, los middlewares, el encabezado y `useSearchOrders` (decisión 9). Verificar que los dos archivos son JSON válido, que el diff solo cambia textos, anchos y posiciones, y que ningún texto se sale de su caja
- [x] 3.5 Verificar que `npm run build`, `typecheck`, `lint` y `test` terminan con código 0 desde la raíz en PowerShell

## 4. Modelo de datos

- [x] 4.1 Cambiar primero las pruebas al modelo nuevo: tablas, columnas y estados, comparando los estados con la lista literal de la especificación y no con el enum generado. Verificar que fallan por esos nombres
- [x] 4.2 Pasar `schema.prisma` a inglés y borrar la migración `20261225221119_inicial`. Comprobar que el volumen solo contiene las bases del proyecto con datos de la semilla y, si hay algo más, detenerse y preguntar. Ejecutar `docker compose down -v`, autorizado por Desarrollador (taypedev), levantar la base con `docker compose up -d --wait db` y crear la migración `init`. Verificar que es la única, que existen solo `User`, `Order` y `Session` además de la tabla de Prisma, y que `prisma migrate diff` no encuentra diferencias
- [x] 4.3 Adaptar las consultas, la semilla y sus datos, con los estados y las claves de las medidas en inglés, y quitar la línea temporal de `workshopName`. Verificar que ejecutar `npm run db:seed` dos veces deja 2 talleres y 25 pedidos, y que las pruebas de 4.1 pasan
- [x] 4.4 Actualizar los estados en `CLAUDE.md`, las tablas en el diagrama 1 y todo el modelo en el diagrama 2, con las mismas comprobaciones de 3.4. Anotar en `docs/IA-LOG.md` la decisión de empezar la base de cero en vez de renombrar
- [x] 4.5 Verificar que `npm run build`, `typecheck`, `lint` y `test` terminan con código 0 desde la raíz en PowerShell

## 5. Capas de la API

- [x] 5.1 Crear `domain/user.ts`, `domain/errors.ts`, el port `user-repository.ts`, `auth-service.ts` y `prisma-user-repository.ts`, moviendo la lógica que hoy está en `auth-routes.ts`. Verificar que `typecheck` pasa
- [x] 5.2 Separar en `http` los controladores, `require-auth.ts` y `http-error.ts`, y llevar el almacén de sesiones a `infrastructure`. `auth-routes.ts` solo conecta rutas, y `error-handler.ts` convierte `InvalidCredentialsError` en 401. Verificar que `typecheck` pasa
- [x] 5.3 Hacer que `createApp` reciba `users` en vez del cliente de Prisma, y que `server.ts` y las ayudas de prueba construyan el repositorio. Verificar que pasan las 32 pruebas sin cambiar lo que esperan
- [x] 5.4 Agregar a `eslint.config.js` las prohibiciones entre capas de la API. Verificar que `lint` falla al importar por un momento `infrastructure` desde `application`, `express` desde `domain` y `http` desde `infrastructure`, y que pasa al deshacerlo
- [x] 5.5 Verificar que `npm run build`, `typecheck`, `lint` y `test` terminan con código 0 desde la raíz en PowerShell

## 6. Capas de la web

- [x] 6.1 Separar `useHealth` en `application/use-health.ts` y `HealthStatus` en `ui/organisms/health-status.tsx`, sin cambiar textos ni roles. Verificar en el navegador los estados de carga, éxito y error, también con respuestas de forma inesperada: `{ "status": "otro" }`, el contrato anterior y texto que no es JSON
- [x] 6.2 Agregar a `eslint.config.js` las prohibiciones entre capas de la web. Verificar que `lint` falla al importar por un momento `infrastructure` desde un organismo y `application` desde un átomo, y que pasa al deshacerlo
- [x] 6.3 Verificar que `npm run build`, `typecheck`, `lint` y `test` terminan con código 0 desde la raíz en PowerShell

## 7. Comprobación final

- [x] 7.1 Buscar los nombres anteriores en el código, los scripts, `CLAUDE.md` y los diagramas. Verificar que solo quedan en `openspec/` y en las excepciones de la decisión 1
- [x] 7.2 Verificar desde una instalación limpia que `npm ci`, `build`, `typecheck`, `lint` y `test` terminan con código 0 en PowerShell, con 32 pruebas o más
- [x] 7.3 Con `npm run dev` y un taller de la semilla, verificar login, `/api/auth/me`, logout y la página de salud. Cerrar los servidores y confirmar que los puertos 3000 y 5173 quedaron libres

## Workflow follow-up

- Antes de archivar, revisar el cambio con el agente `revisor-nucleo` y la página de salud con `revisor-a11y`.
- Archivar el cambio cuando Desarrollador (taypedev) lo apruebe.
