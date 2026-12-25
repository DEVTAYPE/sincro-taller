# Proposal

## Why

La API solo responde a la consulta de salud: no guarda nada ni sabe quién la usa. Cada pedido pertenece a un taller y ningún taller puede ver los de otro, así que la persistencia y la sesión deben existir antes que las rutas de pedidos.

## What Changes

- Prisma con PostgreSQL y los modelos `Usuario`, `Pedido` y `Sesion`. Todas las tablas, incluida la de sesiones, se crean con migraciones de Prisma.
- Semilla repetible: dos talleres de ejemplo y 25 pedidos repartidos entre los cinco estados.
- Esquema Zod de login en `packages/schemas`, con mensajes en español, y contratos de la respuesta de usuario y de error.
- `POST /api/auth/login`, `POST /api/auth/logout` y `GET /api/auth/me`.
- Sesión con `express-session` guardada en PostgreSQL. Cookie `httpOnly` y `sameSite=lax`, con `secure` configurable. La sesión se regenera al iniciar.
- Contraseñas con `bcryptjs` y un único error 401 para correo o contraseña incorrectos.
- Middlewares `requiereAuth`, `validar(esquema)` y `manejoErrores`, con un formato único de error: `{ mensaje, errores: { campo: mensaje } }`.
- Pruebas con Supertest contra una base de datos separada.
- `apps/api/.env.example` documentado. El `.env` lo crea Desarrollador (taypedev).

Fuera de alcance: rutas de pedidos, pantallas, registro, recuperación de contraseña y límite de intentos de login. El esquema Zod del pedido y de sus medidas llega con las rutas de pedidos.

## Capabilities

### New Capabilities

- `base-de-datos`: creación reproducible de las tablas y carga repetible de datos de ejemplo.
- `autenticacion`: inicio y cierre de sesión de un taller, consulta del taller actual y protección de rutas privadas.
- `errores-de-la-api`: formato único de las respuestas de error y mensajes por campo.

### Modified Capabilities

Ninguna. `GET /api/salud` sigue respondiendo sin sesión y sin depender de la base de datos.

## Impact

- **Código**: `apps/api` (Prisma, rutas, middlewares, pruebas), `packages/schemas` (login y contratos), scripts en la raíz, `.gitignore` y `eslint.config.js` (excluir el cliente generado). `docker-compose.yml` y `apps/web` no cambian.
- **Dependencias pedidas**: `prisma`, `@prisma/client`, `express-session` y `bcryptjs`.
- **Dependencias adicionales por aprobar** (ver design.md, decisiones 1 y 3): `@prisma/adapter-pg` y `pg`, que Prisma 7 exige para conectarse a PostgreSQL; `connect-pg-simple`, que guarda las sesiones; y los tipos `@types/express-session`, `@types/connect-pg-simple` y `@types/pg`.
- **Versión de Prisma**: 7.10.1, no la 8.0.1 que npm instala por defecto (ver design.md, decisión 1).
- **Entorno**: `npm run dev` y `npm run test` pasan a necesitar PostgreSQL (`docker compose up -d db`) y `apps/api/.env`. `build`, `typecheck` y `lint` no.
