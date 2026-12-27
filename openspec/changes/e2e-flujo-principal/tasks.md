# Tasks

Dos grupos. Al terminar cada uno, detenerse para que Desarrollador (taypedev) revise el diff y haga el commit. Las pruebas necesitan la base encendida: `docker compose up -d db`. Al terminar cada comprobación, confirmar que los puertos 3100 y 5273 quedaron libres.

## 1. Configuración y flujo principal

- [x] 1.1 Crear el workspace `e2e` con `@playwright/test`, su `tsconfig.json` y sus scripts, y agregar `test:e2e` en la raíz (design.md, decisión 1). Instalar Chromium con `npx playwright install chromium`. Verificar que `npm run typecheck` incluye `@sincro/e2e` y que `npm test` no lo ejecuta
- [x] 1.2 Mover `migrate` a `testing/migrate-database.ts` sin cambiar lo que hace. Verificar que `npm test` sigue pasando
- [x] 1.3 Implementar `testing/start-e2e.ts` y el script `start:e2e` (decisión 2). Verificar que crea `sincro_taller_e2e` con 2 talleres y 25 pedidos, que una segunda ejecución la deja igual, y que con PostgreSQL inaccesible el mensaje indica `docker compose up -d db` y no muestra la contraseña
- [x] 1.4 Aceptar `API_URL` en `vite.config.ts` y escribir `playwright.config.ts` con los dos servidores, `locale`, `--lang` y el trace (decisiones 3 y 4). Verificar que sin la variable `npm run dev` sigue usando el puerto 3000, y que `apps/web/dist` no cambia
- [x] 1.5 Escribir `support/log-in.ts` y `tests/main-flow.spec.ts` (decisiones 5 a 7). Verificar que pasa con `npm run test:e2e`, y que falla si por un momento el filtro deja de enviarse a la API
- [x] 1.6 Verificar en PowerShell las garantías del comando: con `npm run dev` abierto, los talleres, pedidos y sesiones de desarrollo son los mismos antes y después; con un servidor HTTP en el 3100 termina con error; con una prueba que falla a propósito, el código es distinto de 0, existe el trace, `git status` no lo lista y los puertos quedan libres
- [x] 1.7 Documentar en `README.md` la instalación de Chromium, `npm run test:e2e`, la base que usa y cómo abrir un trace, y agregar `e2e` a los workspaces de `CLAUDE.md`. Verificar que los comandos funcionan tal como están escritos
- [x] 1.8 Verificar que `npm run build`, `npm run typecheck`, `npm run lint`, `npm test` y `npm run test:e2e` terminan con código 0 desde la raíz en PowerShell

## 2. Teclado, fallo y URL

- [ ] 2.1 Escribir `support/tab-to.ts` y `tests/keyboard.spec.ts` (decisión 7). Verificar que pasa, que no contiene `click(` ni `fill(`, tampoco en sus ayudas, y que falla si por un momento se quita el contorno de `:focus-visible` en `styles.css`
- [ ] 2.2 Escribir `tests/simulated-failure.spec.ts`, reteniendo la petición con `page.route` (decisión 6). Verificar que pasa, que la respuesta 500 viene de la API, y que falla si por un momento `onMutate` no escribe el estado nuevo o `onError` no lo revierte
- [ ] 2.3 Escribir `tests/url-filters.spec.ts` (decisión 7). Verificar que pasa, y que falla si por un momento la búsqueda deja de usar `replace`
- [ ] 2.4 Verificar que no hay esperas fijas (`waitForTimeout`) ni selectores CSS en `e2e/`, y que las cuatro pruebas pasan 5 veces seguidas con `--repeat-each=5` y cada una por separado
- [ ] 2.5 Verificar que `openspec validate e2e-flujo-principal --strict` pasa y que `npm run build`, `npm run typecheck`, `npm run lint`, `npm test` y `npm run test:e2e` terminan con código 0 desde la raíz en PowerShell

## Workflow follow-up

- Anotar en `docs/IA-LOG.md` las correcciones que haga Desarrollador (taypedev) durante el cambio.
- Antes de archivar, revisar el cambio con el agente `revisor-nucleo`.
- Archivar el cambio cuando Desarrollador (taypedev) lo apruebe.
