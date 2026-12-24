# Proposal

## Why

El repositorio solo tiene documentación y un `docker-compose.yml` con la base de datos: no hay dónde escribir código. Antes de construir pedidos hace falta una base en la que cliente y servidor compartan un mismo contrato, probada de punta a punta con el caso más pequeño posible: la salud del servicio.

## What Changes

- Monorepo con npm workspaces: `packages/schemas`, `apps/api` y `apps/web`.
- `packages/schemas`: paquete TypeScript con Zod. Contiene solo el esquema de la respuesta de salud.
- `apps/api`: Express con `GET /api/salud`, que responde `{ "estado": "ok" }`. La creación de la app queda separada del arranque del servidor.
- `apps/web`: React con Vite. Una página consulta `/api/salud` con TanStack Query, valida la respuesta con el esquema compartido y muestra carga, error o éxito. En desarrollo llega a la API por el proxy de Vite.
- TypeScript estricto en los tres paquetes. ESLint falla con `any` explícito y con `@ts-ignore`.
- Scripts en la raíz, ejecutables desde PowerShell: `dev`, `build`, `typecheck`, `lint` y `test`.
- Una prueba de la API con Vitest y Supertest.

Fuera de alcance: Prisma, login, pedidos, Playwright y Dockerfiles. Tampoco se incluyen React Router, MSW ni pruebas automáticas de la web, porque aún no hay nada que los necesite.

## Capabilities

### New Capabilities

- `salud-del-servicio`: consulta pública del estado de la API y su presentación en la web, con estados de carga, error y éxito.

### Modified Capabilities

Ninguna.

## Impact

- **Código**: archivos nuevos en la raíz, `packages/schemas`, `apps/api` y `apps/web`. `docker-compose.yml` no cambia.
- **API**: se agrega `GET /api/salud`, sin autenticación.
- **Dependencias pedidas**: TypeScript, Zod, Express, React, Vite, TanStack Query, ESLint, Vitest y Supertest, con sus tipos y complementos.
- **Dependencia adicional por aprobar**: `concurrently`, solo de desarrollo, para que `npm run dev` levante varios procesos a la vez en Windows (ver design.md, decisión 5).
- **Entorno**: Node 22.18 o superior.
- **Puertos en desarrollo**: 3000 (API) y 5173 (web).
