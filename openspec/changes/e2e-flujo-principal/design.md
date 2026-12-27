# Design

## Context

Motivación en proposal.md; comportamiento en `specs/`. Condicionan el diseño:

- Playwright levanta sus servidores **antes** de `globalSetup`. La base no se puede preparar ahí: la API ya estaría conectada.
- `server.ts` lee su configuración de `process.env` al importarse, y una variable ya definida gana a la del `.env`.
- `prepare-database.ts` ya crea la base de `npm test` con las migraciones, y traduce el error de PostgreSQL apagado.
- `vite.config.ts` fija el puerto 5173 y la API en el 3000.

Se probó un prototipo fuera del repositorio, con Playwright 1.66.1, en PowerShell y con un PostgreSQL desechable: 25 de 25 ejecuciones correctas con 4 procesos en paralelo, unos 20 segundos por ejecución completa y los puertos libres al terminar, también tras un fallo. De ahí salen las mediciones que se citan abajo.

## Goals / Non-Goals

**Goals:**

- Que sea imposible llegar a la base de desarrollo por un error de configuración, y no solo improbable.
- Que ninguna prueba dependa de otra ni de cuánto tarda la API.

**Non-Goals:**

- Cubrir con E2E lo que ya prueban Vitest y MSW.
- Levantar PostgreSQL. El comando lo necesita encendido, como `npm test`.

## Decisions

### 1. Archivos

```
package.json *              + "e2e" en workspaces y el script test:e2e
e2e/
  package.json              @sincro/e2e: test:e2e y typecheck, sin "test"
  tsconfig.json
  playwright.config.ts
  support/  log-in.ts       login con ratón, para los casos 1, 3 y 4
            tab-to.ts       llegar a un control con Tab y comprobar su foco
  tests/    main-flow.spec.ts   keyboard.spec.ts
            simulated-failure.spec.ts   url-filters.spec.ts
apps/api/
  package.json *            + start:e2e
  src/testing/  start-e2e.ts          base nueva y después la API
                migrate-database.ts   sale de prepare-database.ts
                prepare-database.ts * lo importa
apps/web/vite.config.ts *   la dirección de la API acepta API_URL
README.md *   CLAUDE.md *
```

`*` ya existe y se modifica. `e2e` es un workspace para que `npm run typecheck` lo incluya sin cambios. Su script no se llama `test`: así `npm test` no abre navegadores. Usa los tipos de Node, que ya están en el repositorio, porque los de Playwright los necesitan.

*Alternativa:* dentro de `apps/web`. Vitest tomaría los `.spec.ts` como suyos, y estas pruebas también son de la API.

### 2. La base se deriva de la de desarrollo

`start-e2e.ts` toma `DATABASE_URL` del `.env` y le agrega `_e2e` al nombre: `sincro_taller` pasa a `sincro_taller_e2e`. Un nombre con un sufijo nunca es igual al original, y tampoco al de `npm test`, que termina en `_test`. PostgreSQL recorta los nombres de más de 63 bytes: uno largo perdería el sufijo, y el paso 1 borraría la base de desarrollo. Por eso `start-e2e.ts` lo rechaza antes de conectarse. No hay una variable que se pueda escribir mal, ni nada que agregar al `.env`.

Después, en el mismo proceso y en este orden:

1. Se conecta a `postgres`, la base de administración, y borra la E2E si existe, con `DROP DATABASE … WITH (FORCE)`. `FORCE` cierra las conexiones que haya dejado una ejecución interrumpida.
2. Aplica las migraciones, que crean la base, y carga la semilla con `seedDatabase`.
3. Pone la dirección nueva en `process.env` e importa `server.ts`.

Que sea un solo proceso garantiza el orden, y evita pasar la dirección de un comando a otro. Con PostgreSQL apagado, el paso 1 falla con `ECONNREFUSED`: se traduce al mismo mensaje que da `npm test`. Un error de conexión nunca se muestra con la dirección, que lleva la contraseña.

*Alternativas:*

- `DATABASE_URL_E2E`, como la de `npm test`: obliga a cada persona a editar su `.env`, y a comprobar que no apunte a la de desarrollo.
- Vaciar las tablas en vez de borrar la base: si cambia una migración ya aplicada, la base vieja falla hasta que alguien la borre a mano.
- `prisma migrate reset`: borra la base que encuentre en `DATABASE_URL`, sin importar su nombre.

### 3. Servidores propios

| | Desarrollo | E2E |
| --- | --- | --- |
| API | 3000 | 3100 |
| Web | 5173 | 5273 |

Playwright los levanta con `webServer` y `reuseExistingServer: false`: si un puerto ya responde, termina con un error. Con los de desarrollo, reutilizarlos escribiría en la base equivocada.

El puerto se declara con `port` y no con `url`, aunque Playwright lo dé por obsoleto. `port` comprueba la conexión; `url`, la respuesta HTTP, y no cuenta como ocupado un puerto cuyo programa contesta 404 o no habla HTTP: el comando esperaba un minuto y terminaba sin nombrar la dirección. Si una versión futura retira `port`, habrá que comprobar el puerto antes de lanzar Playwright.

La configuración viaja en `env`, sin sintaxis de una consola en particular. La API recibe `PORT`, un `SESSION_SECRET` fijo, `COOKIE_SECURE=false`, porque se sirve por HTTP, y `ALLOW_SIMULATED_FAILURE=true`; la web, `API_URL` y `VITE_TEST_MODE=true`.

**La web se compila y se sirve con `vite preview`**, que hereda el proxy de desarrollo. Tarda menos de un segundo y prueba lo que se publica. El resultado va a `e2e/dist`, que git y ESLint ya ignoran: en `apps/web/dist` quedaría una versión con el modo prueba activo, y alguien podría publicarla.

*Alternativa:* `vite` en modo desarrollo. Puede recargar la página a mitad de una prueba al preparar sus dependencias, y compartiría esa caché con `npm run dev`.

### 4. Navegador

Solo el proyecto `chromium`, con `locale: "es-PE"`, `trace: "retain-on-failure"` y sin reintentos: uno escondería una prueba inestable.

**Además hace falta `--lang=es-PE`.** `locale` cambia `navigator.language`, pero no el orden del campo de fecha. Sin ese argumento, teclear `05032027` guardó el 3 de mayo; con él, el 5 de marzo.

Chromium se instala una vez con `npx playwright install chromium`, y se explica en el README. No va dentro de `test:e2e`, que descargaría cientos de megas sin avisar.

### 5. Datos: cada prueba, lo suyo

Los casos 1 y 2 crean pedidos, y lo hacen con «Sastrería Manuel». Los casos 3 y 4 solo leen los de la semilla, con «Taller Rosa»: el fallo simulado no cambia nada. Así ninguno altera los resultados de otro, y pueden correr en paralelo. El cliente del caso 1 lleva un sufijo aleatorio, para que buscarlo dé un solo resultado aunque se repita la prueba sobre la misma base.

### 6. Esperar sin tiempos fijos

- **Selectores**: `getByRole` y `getByLabel`. Los datos de la ficha se leen por sus roles `term` y `definition`. Los textos sin un rol propio, como los avisos, las notas y el resumen del listado, con `getByText`.
- **Un avance guardado**: se espera la respuesta del `PATCH`, y su espera se registra antes de pulsar. La ficha cambia antes de que la API conteste: recargar en ese momento cancelaría la petición.
- **El estado optimista del caso 3**: la API responde en milisegundos, y «En corte» podría pasar sin que la prueba lo vea. `page.route` retiene la petición hasta comprobarlo, y después la deja seguir a la API real con `route.continue()`. No se simula ninguna respuesta: el 500 lo da la API. La consulta que la ficha repite tras el fallo se retiene igual: también trae «Pendiente», y sin eso la prueba pasaba aunque `onError` no revirtiera nada.

### 7. Qué comprueba cada caso

| Caso | Detalle |
| --- | --- |
| Flujo principal | «Pedido creado» y los datos en la ficha. Tras avanzar, búsqueda y filtro «En corte» dan un solo pedido. Desde su ficha se pulsa «Copiar enlace de seguimiento» y se lee el portapapeles. El enlace se abre con `browser.newContext()`, sin cookies: se ven los cuatro datos, y no el teléfono |
| Teclado | Solo `page.keyboard`. `tabTo(control)` pulsa Tab hasta que el control tiene el foco, con un límite, y comprueba su contorno de 3 px. Tras avanzar, el foco sigue en el botón. Al recargar, el estado se conserva |
| Fallo simulado | «Marta Quispe», en `PENDING`. Texto completo del aviso, y «Pendiente» antes y después de recargar |
| Filtros en la URL | Se abre el enlace sin sesión, así que también pasa por el login. Dirección, filtro marcado, texto del campo y número de pedidos: 2 en el enlace, 4 con «Todos», 1 con «salud» y 2 al volver. Un solo «Atrás» demuestra que las letras no crean historial |

El foco se comprueba en los controles que se usan, y no en cada parada de Tab. En el botón del calendario, dentro del campo de fecha, el anillo lo dibuja el navegador y la página no puede leerlo; en una captura se comprobó que se ve.

El portapapeles de Windows no cambia al ejecutar las pruebas sin ventana. Con `--headed` no se midió.

## Risks / Trade-offs

- [`DATABASE_URL` apunta a un servidor remoto] → Se crearía ahí una base `_e2e`, pero la original no se toca. El README aclara que el comando usa el servidor del `.env`.
- [Dos `test:e2e` a la vez comparten base y puertos] → El segundo borraría la base del primero antes de encontrar el puerto ocupado. Playwright revisa el puerto antes de lanzar el comando, así que solo ocurre si empiezan casi juntos. Se acepta.
- [`npm run dev` abierto: el comando vuelve a compilar los esquemas y el cliente de Prisma] → La API de desarrollo puede reiniciarse un momento, igual que hoy con `npm test`. No pierde datos ni sesiones.
- [Al actualizar Playwright cambia la versión de Chromium] → El error de Playwright da el comando para instalarla.
