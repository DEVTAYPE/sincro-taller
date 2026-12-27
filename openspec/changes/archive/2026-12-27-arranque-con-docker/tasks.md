# Tasks

Un solo grupo. Al terminarlo, detenerse para que Desarrollador (taypedev) revise el diff y haga el commit.

Las comprobaciones con la base vacía se hacen en una copia del repositorio fuera de él, con otro nombre de proyecto (`docker compose -p`) y un archivo adicional que cambie los puertos: el 5432 ya lo usa la base de desarrollo. **Nunca ejecutar `docker compose down -v` sobre el proyecto `sincro-taller`**: borraría los datos de desarrollo. Al final, eliminar los contenedores, volúmenes e imágenes de la copia.

## 1. Arranque con Docker

- [x] 1.1 Crear `.dockerignore` (design.md, decisión 7) y agregar `Dockerfile` a las excepciones de nombres de `CLAUDE.md`. Verificar, con las imágenes de 1.3 y 1.4 construidas en una carpeta que sí tiene `apps/api/.env`, `node_modules` y `dist`, que ningún `.env` ni `.git` aparece dentro de ellas
- [x] 1.2 Pasar `prisma` a `dependencies` en `apps/api/package.json`, con la misma versión, y actualizar `package-lock.json`. Verificar que `npm ci --dry-run` termina con código 0 y que el diff del lockfile no cambia la versión de ningún paquete
- [x] 1.3 Escribir `apps/api/Dockerfile` (decisiones 2 y 3). Verificar que la imagen se construye, corre con el usuario `node`, no contiene `vitest` ni la caché de npm, y que sin `DATABASE_URL` el contenedor termina con un código distinto de 0
- [x] 1.4 Escribir `apps/web/Dockerfile` y `apps/web/nginx.conf` (decisión 5). Verificar que la imagen se construye, que `nginx -t` acepta la configuración, y que la casilla del fallo simulado solo aparece si se construye con `VITE_TEST_MODE=true`
- [x] 1.5 Agregar `api` y `web` a `docker-compose.yml`, con los valores de demostración comentados, y cambiar la comprobación de `db` (decisiones 4 y 6). Verificar con `docker compose config` que solo se publican el 8080 y el 5432
- [x] 1.6 Verificar el arranque en una copia sin `.env`, `node_modules` ni base previa: los tres servicios quedan en marcha con 2 talleres y 25 pedidos. Repetirlo 3 veces borrando solo el volumen de la copia, sin ningún error de conexión de la API
- [x] 1.7 Verificar en esa copia las direcciones y el proxy: `/pedidos?status=CUTTING&page=1`, `/pedidos/nuevo` y `/seguimiento/<token>` responden 200 con la página; `/assets/no-existe.js`, 404; `/api/orders` sin sesión, 401 en JSON; y `/api/tracking/a%2Fb`, el 404 en JSON de la API
- [x] 1.8 Verificar en esa copia los reinicios: crear un pedido, avanzar otro y ejecutar `down` y `up`. Los pedidos y sus tokens son iguales y la sesión sigue abierta. Con un pedido de ejemplo eliminado, vuelve solo ese. Con la API recreada en otra IP, la web se recupera sin reiniciarse. Con una migración inválida solo en la copia, la API termina con error y la web no arranca
- [x] 1.9 Verificar en un navegador real: login, recarga del listado con filtros, fallo simulado con su reversión y aviso, y enlace de seguimiento copiado desde la ficha y abierto sin sesión
- [x] 1.10 Actualizar `README.md` (decisión 8). Verificar que cada comando funciona en PowerShell tal como está escrito, y que las credenciales coinciden con las de `apps/api/.env.example`
- [x] 1.11 Verificar que el desarrollo sigue igual, con `docker compose up` del propio repositorio en marcha: los talleres y pedidos de desarrollo no cambian, salvo los de ejemplo que falten; `npm run dev` responde en el 5173; y `npm run test:e2e` pasa. Cerrar lo abierto y confirmar que los puertos 3000, 5173, 3100, 5273 y 8080 quedaron libres, con `db` encendida como estaba
- [x] 1.12 Verificar que `openspec validate arranque-con-docker --strict` pasa y que `npm run build`, `npm run typecheck`, `npm run lint` y `npm test` terminan con código 0 desde la raíz en PowerShell

## Workflow follow-up

- Anotar en `docs/IA-LOG.md` las correcciones que haga Desarrollador (taypedev) durante el cambio.
- Antes de archivar, revisar el cambio con el agente `revisor-nucleo`.
- Archivar el cambio cuando Desarrollador (taypedev) lo apruebe.
