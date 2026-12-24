# Design

## Context

Repositorio sin código (motivación en proposal.md). Condicionan el diseño:

- Windows con PowerShell: los scripts no pueden depender de bash.
- Node 26.13 y npm 11.20 en el equipo. Node ejecuta archivos `.ts` de forma nativa; se comprobó con dos módulos que se importan entre sí.
- `typescript-eslint` 8.77 admite TypeScript `>=4.8.4 <6.1.0`, y la última versión publicada de TypeScript es 7.1.2.

## Goals / Non-Goals

**Goals:**

- Que un cambio en el contrato compartido rompa la compilación de quien no lo cumpla.
- Que cada script funcione desde un clon limpio, sin pasos manuales previos salvo `npm install`.
- Que la app Express se pueda probar sin abrir un puerto.

**Non-Goals:**

- Empaquetar para producción o servir la web desde Express: se decide con los Dockerfiles.
- Resolver configuración de entorno más allá del puerto de la API.

## Decisions

### 1. TypeScript 6.0, no 7

Se fija `~6.0.3`. Con TypeScript 7, `typescript-eslint` queda fuera de su rango soportado, y de él dependen las dos reglas de lint obligatorias. *Alternativa:* forzar la instalación con `--legacy-peer-deps`; se descarta porque oculta incompatibilidades reales.

### 2. `packages/schemas` se consume compilado

El paquete se llama `@sincro/schemas` y sus `exports` apuntan a `dist` (JavaScript y tipos). Así la API compilada importa JavaScript normal, también dentro de un contenedor.

El costo es que `dist` debe existir. Por eso los scripts de la raíz `dev`, `typecheck` y `test` compilan primero los esquemas, y `build` respeta el orden esquemas → apps. *Alternativa:* exportar `src/index.ts`; ahorra ese paso, pero la API de producción dependería de ejecutar TypeScript desde otro paquete.

El esquema usa el literal `"ok"`, no un texto libre, para que cualquier otro valor sea inválido. El tipo se deriva del esquema con `z.infer`; no se escribe a mano.

### 3. App y servidor en archivos distintos

- `apps/api/src/app.ts` exporta `crearApp()`, que configura rutas y no escucha ningún puerto.
- `apps/api/src/servidor.ts` llama a `crearApp()` y escucha en `PORT`, o en 3000 si no está definido.

Supertest recibe el resultado de `crearApp()`. Se usa una función y no una instancia exportada para que cada prueba tenga su propia app y, más adelante, reciba dependencias simuladas.

### 4. API en desarrollo con `node --watch`

Se ejecuta `node --watch src/servidor.ts`, sin `tsx` ni `nodemon`. Exige importar con extensión `.ts`, `erasableSyntaxOnly` y `rewriteRelativeImportExtensions`, para que `tsc` emita rutas `.js` en `dist`. Se declara `engines.node >= 22.18`. *Alternativa:* `tsx`; funciona, pero suma una dependencia para algo que Node ya hace.

### 5. `concurrently` para `npm run dev`

`dev` levanta tres procesos: esquemas en modo observación, API y web. npm ejecuta los workspaces en serie, así que el primero bloquearía a los demás, y `&` no sirve en `cmd.exe`, que es quien ejecuta los scripts de npm en Windows. `concurrently` además cierra todos los procesos si uno falla. *Alternativas:* tres terminales, que incumple el arranque con un comando, o un script propio, que habría que mantener.

Es la única dependencia que la petición no menciona. Aprobar este plan la aprueba.

Los argumentos con espacios van entre comillas dobles escapadas; las simples no funcionan en `cmd.exe`.

### 6. Proxy de Vite sin CORS

Vite reenvía `/api` a `http://localhost:3000` sin reescribir la ruta. La web usa siempre rutas relativas y el navegador ve un solo origen, lo que evita configurar CORS y facilitará la cookie de sesión. El puerto 5173 usa `strictPort`: si está ocupado, falla con un aviso en vez de cambiar de puerto.

### 7. Consulta en la web

La función de consulta lanza un error si la respuesta no es 2xx y pasa el JSON por el esquema compartido, que lanza si no coincide. TanStack Query convierte ambos casos, y la falla de red, en el mismo estado de error.

Se usa `retry: false` en esta consulta: los tres reintentos por defecto dejarían la página unos 7 segundos en carga con la API apagada. Los mensajes usan `role="status"` (carga y éxito) y `role="alert"` (error).

### 8. TypeScript y ESLint centralizados

`tsconfig.base.json` contiene `strict` y `noUncheckedIndexedAccess`; cada paquete lo extiende y agrega solo lo propio de su entorno. Un único `eslint.config.js` en la raíz usa la configuración recomendada de `typescript-eslint` y declara de forma explícita como `error`:

- `@typescript-eslint/no-explicit-any`
- `@typescript-eslint/ban-ts-comment`, que por defecto prohíbe `@ts-ignore` y permite `@ts-expect-error` con descripción

Ya vienen en la configuración recomendada; se repiten para que una actualización no las relaje sin que se note.

## Risks / Trade-offs

- [`dist` de esquemas desactualizado al ejecutar un script dentro de un solo paquete] → Usar los scripts de la raíz, que recompilan cuando hace falta.
- [Quedarse en TypeScript 6.0] → Actualizar cuando `typescript-eslint` admita la versión 7; el cambio se limita a una línea.
- [`eslint-disable` permite saltarse las reglas] → Se detecta al revisar el diff; no se bloquea por configuración para no impedir excepciones justificadas.
- [Sin pruebas automáticas de la web en este cambio] → Los estados se comprueban en el navegador. Las pruebas con MSW llegan con la primera vista de pedidos.
