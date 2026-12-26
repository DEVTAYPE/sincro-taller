# Proposal

## Why

El código está nombrado en español, con archivos en camelCase y PascalCase, y `apps/api/src/rutas/auth.ts` reúne HTTP, consultas, bcrypt y reglas en una sola función. Los pedidos, la parte más grande del MVP, todavía no existen: fijar ahora los nombres y las capas cuesta poco y evita rehacerlos después.

## What Changes

- **Convenciones en `CLAUDE.md`**: idioma, nombres de archivos, glosario del dominio y capas de la API y de la web.
- **Nombres internos en inglés**: archivos y carpetas en minúsculas separados por guiones, identificadores y scripts de npm (`generar` → `generate`, `db:migrar` → `db:migrate`, `db:semilla` → `db:seed`).
- **BREAKING — contrato HTTP en inglés**:
  - `GET /api/salud` → `GET /api/health`, con `{ "status": "ok" }`.
  - `nombreTaller` → `workshopName` en las respuestas de sesión.
  - `{ mensaje, errores }` → `{ message, errors }` en los errores.
  - La cookie `sesion` pasa a llamarse `session`.
  - Quedan fijados los nombres de lo que aún no existe: `/api/orders`, `/api/tracking/:token` y el encabezado `X-Simulate-Failure`, en lugar de `X-Simular-Fallo`.
- **BREAKING — modelo de datos en inglés**: tablas `User`, `Order` y `Session`, sus columnas, las claves de las medidas y los estados `PENDING → CUTTING → FITTING → READY → DELIVERED`. Una migración inicial nueva reemplaza a la actual y la base se crea desde cero.
- **API por capas**: `http` (rutas, controladores y middlewares), `application` (servicios y ports), `domain` e `infrastructure`.
- **Web por capas**: Atomic Design en `ui`, más `application`, `domain` e `infrastructure`.
- **ESLint vigila** los nombres de archivo y la dirección de los imports entre capas, sin dependencias nuevas.
- **Diagramas de `docs/`**: los nombres técnicos pasan a inglés en los tres; la explicación sigue en español.

Siguen en español los textos de interfaz, los mensajes de error, las rutas que ve el usuario en el navegador (`/pedidos`, `/seguimiento/:token`), los comentarios, las descripciones de las pruebas y la documentación, incluida la de OpenSpec.

Fuera de alcance: rutas y pantallas de pedidos, la simulación de fallos (solo se fija su nombre) y los hooks y agentes de `.claude/`.

## Capabilities

### New Capabilities

Ninguna. Las convenciones y las capas son internas: no agregan comportamiento.

### Modified Capabilities

- `salud-del-servicio`: la ruta y el cuerpo de la respuesta cambian de nombre.
- `autenticacion`: el nombre del taller se devuelve en `workshopName`.
- `errores-de-la-api`: el formato único usa `message` y `errors`.
- `base-de-datos`: los cinco estados de los pedidos de ejemplo pasan a ser códigos en inglés.

## Impact

- **Código**: todo `apps/api`, `apps/web` y `packages/schemas`; `package.json` de la raíz y de la API, `eslint.config.js`, `.gitignore` y `apps/api/.env.example`.
- **Datos**: se borra el volumen `sincro-taller_db_data`, autorizado por Desarrollador (taypedev). Contiene la base de desarrollo y la de pruebas, solo con datos de la semilla: 2 talleres, 25 pedidos y ninguna sesión.
- **Entorno**: `apps/api/.env` no cambia, porque sus variables ya están en inglés. Cambian los comandos `db:migrate` y `db:seed`.
- **Dependencias**: ninguna nueva.
- **Documentación**: `CLAUDE.md`, `docs/IA-LOG.md` (nuevo, exigido por `CLAUDE.md`) y los tres diagramas.
