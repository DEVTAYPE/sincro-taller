# Tasks

Al terminar cada grupo, detenerse para que Desarrollador (taypedev) revise el diff y haga el commit.

## 1. Raíz y schemas

- [x] 1.1 Crear el `package.json` raíz: privado, `type: module`, workspaces `packages/*` y `apps/*`, `engines.node >= 22.18` y dependencias de desarrollo comunes (TypeScript `~6.0.3`, ESLint, `typescript-eslint`, `concurrently`). Verificar que `npm install` termina sin conflictos de dependencias
- [x] 1.2 Crear `tsconfig.base.json` con `strict` y `noUncheckedIndexedAccess`. Verificar con `npx tsc --showConfig` en `packages/schemas`, tras la tarea 1.3, que se heredan
- [x] 1.3 Crear `packages/schemas` (`@sincro/schemas`) con Zod, el esquema de la respuesta de salud, su tipo inferido y `exports` hacia `dist`. Verificar que su `build` genera JavaScript y tipos, y que el esquema acepta `{ estado: "ok" }` y rechaza `{ estado: "otro" }`
- [x] 1.4 Crear `eslint.config.js` con `no-explicit-any` y `ban-ts-comment` como `error`. Verificar que `npm run lint` pasa y que falla con un archivo temporal que contiene un `any` explícito y con otro que contiene `@ts-ignore`; borrar ambos después
- [x] 1.5 Agregar los scripts raíz `build`, `typecheck`, `lint` y `test`. `typecheck` y `test` compilan primero los esquemas; todos omiten los paquetes sin ese script. Verificar que los cuatro terminan con código 0 en PowerShell tras borrar `packages/schemas/dist`

## 2. API

- [x] 2.1 Crear `apps/api` (`@sincro/api`) con Express, su `tsconfig`, y los scripts `dev`, `build`, `start`, `typecheck` y `test`. Verificar que `npm install` termina sin conflictos
- [x] 2.2 Escribir la prueba de `GET /api/salud` con Vitest y Supertest: código 200, contenido JSON, cuerpo exacto y conforme al esquema compartido. Verificar que falla porque la ruta aún no existe
- [x] 2.3 Implementar `crearApp()` en `src/app.ts` con la ruta, sin escuchar ningún puerto. Verificar que la prueba de 2.2 pasa
- [x] 2.4 Implementar `src/servidor.ts`, que escucha en `PORT` o 3000. Verificar que `GET http://localhost:3000/api/salud` responde `{ "estado": "ok" }` con `dev` y con `build` seguido de `start`; cerrar el servidor y confirmar que el puerto quedó libre
- [x] 2.5 Verificar que `npm run build`, `typecheck`, `lint` y `test` terminan con código 0 desde la raíz en PowerShell

## 3. Web

- [x] 3.1 Crear `apps/web` (`@sincro/web`) con React, Vite, TanStack Query, su `tsconfig`, `index.html` en español y los scripts `dev`, `build` y `typecheck`. Configurar el puerto 5173 con `strictPort` y el proxy de `/api` hacia `http://localhost:3000`. Verificar que `build` y `typecheck` pasan
- [x] 3.2 Implementar la consulta de salud, que falla si la respuesta no es 2xx o no cumple el esquema compartido, y la página con carga, error y éxito. Verificar que `npm run typecheck` pasa
- [x] 3.3 Agregar el script raíz `dev`, que levanta esquemas en observación, API y web con `concurrently`. Verificar en PowerShell que un solo `npm run dev` deja respondiendo los puertos 3000 y 5173
- [x] 3.4 Comprobar en el navegador los escenarios de la spec: carga (respuesta demorada), éxito, API apagada, código 500 y cuerpo inválido. Verificar que cada uno muestra un único mensaje en español con el rol accesible previsto
- [x] 3.5 Comprobación final desde una instalación limpia: `npm ci`, `build`, `typecheck`, `lint` y `test` terminan con código 0 en PowerShell. Verificar además que los puertos 3000 y 5173 quedaron libres
