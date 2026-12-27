# Proposal

## Why

Hoy, probar la aplicación exige Node.js, crear un `.env`, generar un secreto y ejecutar cinco comandos. Quien evalúa el reto debe poder clonar el repositorio y verla funcionando solo con Docker. Es lo que falta del punto 8 del núcleo obligatorio: el arranque con un comando.

## What Changes

- **`docker compose up` levanta todo**: base de datos, API y web, en ese orden y sin crear ningún archivo. La aplicación queda en <http://localhost:8080>.
- **La base se prepara sola**: en cada arranque la API aplica las migraciones pendientes y carga los datos de ejemplo que falten. Reiniciar no duplica pedidos ni pisa cambios.
- **La web se sirve compilada**, con la API bajo la misma dirección. Recargar `/pedidos` o abrir un enlace de `/seguimiento/:token` funciona.
- **El fallo simulado viene activo** en la web y en la API, para poder ver cómo se revierte un cambio de estado.
- **Valores de demostración en `docker-compose.yml`**, señalados como no aptos para producción.
- **La comprobación de salud de `db` cambia**: hoy puede darse por lista antes de aceptar conexiones, y el primer arranque fallaría.
- **`README.md`** empieza por este arranque. El de desarrollo se mantiene.

Un solo puerto nuevo, el 8080. `db` conserva el 5432, y la API no publica ninguno. `npm run dev` y `npm run test:e2e` se usan igual que antes.

Fuera de alcance: integración continua, despliegue, orquestadores, HTTPS, publicar las imágenes y cambios en el comportamiento de la web, la API o la semilla.

## Capabilities

### New Capabilities

- `arranque-de-la-aplicacion`: levantar la aplicación completa con un comando, qué queda disponible, qué pasa con los datos al reiniciar y qué se publica.

### Modified Capabilities

Ninguna. `base-de-datos` ya exige migraciones y semilla repetibles, y `pruebas-de-punta-a-punta` no cambia.

## Impact

- **Archivos nuevos**: `.dockerignore`, `apps/api/Dockerfile`, `apps/web/Dockerfile` y `apps/web/nginx.conf`.
- **`docker-compose.yml`**: servicios `api` y `web`, y la comprobación de salud de `db`. El volumen es el mismo: los datos de desarrollo se conservan, y Docker los comparte con `npm run dev`.
- **Dependencias**: ninguna nueva. `prisma` pasa de `devDependencies` a `dependencies` en `apps/api`, con la misma versión, porque ahora aplica las migraciones al arrancar. Cambia `package-lock.json`.
- **Código de la web y la API**: sin cambios.
- **Documentación**: `README.md`, y `Dockerfile` entre las excepciones de nombres de `CLAUDE.md`.
