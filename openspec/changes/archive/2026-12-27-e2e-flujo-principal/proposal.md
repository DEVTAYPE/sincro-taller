# Proposal

## Why

Las pruebas de la web reemplazan la red con MSW, y las de la API no abren un navegador: ninguna demuestra que las tres piezas funcionen juntas. Este cambio agrega cuatro pruebas en Chromium contra la web, la API y PostgreSQL reales, y completa el punto 8 del núcleo obligatorio, salvo el arranque con un comando.

## What Changes

- **`npm run test:e2e`**, desde la raíz y en PowerShell: crea desde cero una base exclusiva, levanta la API y la web en puertos propios, ejecuta las pruebas y cierra todo. Se puede usar con `npm run dev` abierto.
- **Cuatro casos**, y ninguno más:
  1. Flujo principal: login, crear un pedido, verlo en la ficha, avanzar su estado, encontrarlo con búsqueda y filtro, y abrir su seguimiento en un contexto sin sesión.
  2. El mismo flujo hasta avanzar el estado, solo con el teclado y comprobando que el foco se vea.
  3. Fallo simulado: el estado cambia, se revierte, aparece el aviso y, al recargar, sigue el anterior.
  4. Filtros en la URL: abrir un enlace con filtros y volver con «Atrás».
- **La base de desarrollo no se toca**: el nombre de la base E2E se deriva del suyo, y siempre es distinto.
- **Trace de cada prueba que falla**, para ver paso a paso qué ocurrió.

Fuera de alcance: otros navegadores, celular, integración continua, `docker compose up` con toda la aplicación y cambios en el comportamiento de la web o la API.

## Capabilities

### New Capabilities

- `pruebas-de-punta-a-punta`: el comando que comprueba la aplicación completa, qué flujos cubre y qué garantiza sobre los datos de desarrollo.

### Modified Capabilities

Ninguna. Los cuatro casos comprueban requisitos que ya existen en `acceso-web`, `formulario-de-pedido`, `ficha-del-pedido`, `listado-de-pedidos` y `seguimiento`.

## Impact

- **Raíz**: un workspace nuevo, `e2e/`, y el script `test:e2e`. `npm run typecheck` y `npm run lint` también lo revisan; `npm test` no ejecuta estas pruebas.
- **`apps/api`**: un arranque para E2E en `src/testing/`, que no llega a `dist`, y su script.
- **`apps/web`**: `vite.config.ts` acepta otra dirección de la API. Sin la variable, todo sigue igual.
- **Dependencias**: `@playwright/test`, ya prevista en el stack. Chromium se descarga una vez por computadora y ocupa cerca de 1 GB.
- **Entorno**: ninguna variable nueva en `.env`. Hace falta la base encendida, como en `npm test`.
- **Documentación**: `README.md` y la lista de workspaces de `CLAUDE.md`.
