# Design

## Context

Motivación en proposal.md; comportamiento en `specs/`. Condicionan el diseño:

- `packages/schemas` se consume compilado, desde `dist/`: hay que compilarlo antes que la API y la web.
- La API compilada solo necesita Node. `run-seed.ts` también llega a `dist/`.
- El cliente de Prisma se genera en `src/`, y git lo ignora: se genera dentro de la imagen.
- `VITE_TEST_MODE` se lee al compilar la web. Cambiarla al arrancar no tiene efecto.
- `/api/health` responde sin tocar la base, y solo cuando el servidor ya escucha.

Se probó un prototipo fuera del repositorio, con otro nombre de proyecto, otro puerto y un volumen propio, ya eliminados. La primera construcción tardó 68 segundos y el arranque con la base vacía, 13. De ahí salen las mediciones que se citan abajo.

## Goals / Non-Goals

**Goals:**

- Que el primer arranque sea fiable, y no solo los siguientes.
- Que no cambie el código de la web ni el de la API.

**Non-Goals:**

- Imágenes listas para producción: los secretos son públicos y no hay HTTPS.
- Recarga en caliente dentro de Docker. Para desarrollar está `npm run dev`.

## Decisions

### 1. Archivos

```
.dockerignore
docker-compose.yml *      + api y web; cambia la comprobación de db
package-lock.json *
apps/api/
  Dockerfile
  package.json *          prisma pasa a dependencies
apps/web/
  Dockerfile
  nginx.conf
README.md *   CLAUDE.md *
```

`*` ya existe y se modifica. El contexto de los dos Dockerfiles es la raíz, porque necesitan `package-lock.json` y `packages/schemas`. `.dockerignore` va en la raíz por lo mismo.

`Dockerfile` rompe la regla de minúsculas, pero es el nombre que reconocen Docker y los editores. Se agrega a las excepciones de `CLAUDE.md`.

### 2. Imagen de la API

Base `node:22-alpine`, la versión mínima que pide el repositorio. Tres etapas:

1. **manifests**: `package.json` de la raíz, de `schemas` y de `api`, y `package-lock.json`. Al copiarlos antes que el código, un cambio en `src/` no repite la instalación.
2. **build**: `npm ci` de esos workspaces y de la raíz, que tiene TypeScript. Compila `schemas` y después la API, cuyo `build` ya genera el cliente de Prisma.
3. **runtime**: `npm ci --omit=dev`, los dos `dist/` y `apps/api/prisma` con su `prisma.config.ts`. Corre con el usuario `node`.

`npm ci` acepta que falten los manifiestos de `web` y `e2e` si se piden los workspaces con `--workspace`. Así cada imagen instala solo lo suyo.

La caché de npm se monta con `RUN --mount=type=cache`. Sin eso, quedaban 153 MB dentro de la imagen final.

**`prisma` pasa a `dependencies`.** Ahora se usa al arrancar. En el prototipo, `--omit=dev` lo instalaba igual, pero solo porque `@prisma/client` lo declara como opcional: el arranque no debe depender de ese detalle. *Alternativa:* un servicio aparte que migre y termine. Tendría la misma imagen y un paso más que explicar.

### 3. Qué hace la API al arrancar

`npm run db:migrate`, después la semilla compilada y al final el servidor, unidos con `&&` en el `CMD`. Si un paso falla, el contenedor termina con error y no llega a estar sano.

El servidor se lanza con `exec`: reemplaza a la consola y recibe la señal de cierre, que `server.ts` ya atiende. En el prototipo se detuvo en menos de un segundo y con código 0. Sin `exec`, Docker esperaría 10 segundos y lo mataría.

No se usa `npm run db:seed`, que ejecuta los `.ts` y vuelve a generar el cliente: la imagen final no tiene `src/`.

`base-de-datos` prohíbe que la aplicación cree tablas al ejecutarse. Se cumple: las crean las migraciones versionadas, en un paso anterior al servidor.

*Alternativa:* migrar y sembrar desde `server.ts`. También ocurriría en desarrollo y en las pruebas E2E, que hoy deciden cuándo hacerlo.

### 4. Comprobaciones de salud

**`db` pasa a `pg_isready -h 127.0.0.1`.** La primera vez, la imagen de PostgreSQL levanta un servidor temporal que solo atiende por socket, ejecuta la inicialización y lo reinicia. Medido cada 50 ms, `pg_isready` sin `-h` respondió «listo» en ese intervalo mientras la conexión por red fallaba. Si la comprobación cae ahí, la API arranca contra una base que no la acepta. Por TCP solo responde el servidor definitivo. `start_period: 60s` da margen a un equipo lento: sin él, tras unos 50 segundos la base quedaría como no sana y `docker compose up` se cancelaría.

**`api`** consulta `http://127.0.0.1:3000/api/health` con el `wget` que trae Alpine. Como el servidor es el último paso, responder significa que las migraciones y la semilla terminaron. `start_period: 60s` evita darla por caída mientras migra.

`depends_on` usa `condition: service_healthy` en los dos casos.

### 5. Imagen de la web y nginx

Una etapa compila `schemas` y la web; la final es `nginx:1.30-alpine` con `dist/` y `nginx.conf`. `VITE_TEST_MODE` entra como `ARG`, con `false` por defecto: quien construya la imagen sin `docker-compose.yml` no obtiene la casilla.

| Dirección | Respuesta |
| --- | --- |
| `/api/…` | La API, con la ruta sin tocar |
| `/assets/…` | El archivo o 404. Su nombre cambia con el contenido: se guarda en caché un año |
| Lo demás | El archivo si existe; si no, `index.html`, con `no-cache` |

- Los 404 de `/assets/` no devuelven `index.html`: el navegador intentaría ejecutarlo como JavaScript y el error sería confuso.
- `no-cache` en `index.html` evita que, tras reconstruir, el navegador pida archivos que ya no existen.
- **La dirección de la API va en una variable, con el DNS de Docker (`127.0.0.11`) como `resolver`.** Escrita directamente, nginx la resuelve una sola vez, y al recrear la API respondería 502 hasta reiniciar la web. Con la variable, vuelve a buscarla cuando vence la anterior. El DNS de Docker pide recordarla 10 minutos, así que `valid=5s` es lo que permite que la web se recupere en segundos. `proxy_pass` no lleva ruta: así `%2F` llega sin decodificar.
- **`client_max_body_size 0`**: por defecto, nginx rechaza los cuerpos de más de 1 MB con una página propia. Sin ese límite decide la API, que ya tiene el suyo y responde el 413 en JSON.

*Alternativas:* servir la web desde Express, que mezcla dos responsabilidades y obliga a cambiar la API; o `vite preview`, que no está pensado para servir la aplicación.

### 6. Configuración de demostración

| Variable | Valor | Por qué |
| --- | --- | --- |
| `DATABASE_URL` | Con el host `db` | Dentro de Docker, `localhost` es el propio contenedor |
| `SESSION_SECRET` | Fijo y con un texto que diga que es de demostración | Si cambiara en cada arranque, cerraría las sesiones |
| `COOKIE_SECURE` | `false` | Se sirve por HTTP. Con `true`, el login parecería fallar |
| `ALLOW_SIMULATED_FAILURE` | `true` | Con `VITE_TEST_MODE=true` como argumento de construcción de la web |
| `TZ` | `America/Lima` | La semilla calcula las entregas con el día local. En UTC, si se carga después de las 19:00, quedarían un día después |

Van escritos en `docker-compose.yml`, sin `env_file` ni `${…}`: un `.env` ajeno no puede cambiar el resultado. Un comentario los señala como no aptos para producción.

Como esas contraseñas son públicas, el 8080 y el 5432 se publican solo en `127.0.0.1`. Sin la dirección, Docker los abre a toda la red, y otra máquina podría entrar a la web y a la base. A cambio, la aplicación solo se abre desde la computadora donde corre, no desde un celular.

`trust proxy`, pendiente desde `base-datos-y-login`, no hace falta: Express solo lo necesita para `COOKIE_SECURE=true` detrás de un proxy.

### 7. `.dockerignore`

`**/node_modules`, `**/dist`, `**/.env`, `.git` y el cliente generado de Prisma. Los `**/` importan: sin ellos solo se excluye la raíz, y `apps/api/.env` entraría en la imagen. Un `node_modules` de Windows tampoco serviría en Linux.

### 8. README

Empieza con «Probar con Docker»: el comando, la dirección, los dos talleres con sus contraseñas, cómo ver el fallo simulado, cómo detener y cómo borrar los datos con `docker compose down -v`, con la advertencia de que también borra los de desarrollo. Explica que tras actualizar el código hace falta `docker compose up --build`.

## Risks / Trade-offs

- [Un pedido de ejemplo eliminado vuelve al reiniciar, con otro enlace de seguimiento] → Es lo que `base-de-datos` pide a la semilla: crear lo que falta. Los pedidos propios no se ven afectados. Se explica en el README. Evitarlo exige cambiar la semilla, y queda fuera de este cambio.
- [El 5432 o el 8080 ocupado impide el arranque, por ejemplo con un PostgreSQL instalado] → Docker nombra el puerto en el error, y el README dice qué hacer.
- [Docker y `npm run dev` comparten la base] → Es el mismo volumen, y permite pasar de uno a otro sin perder datos.
- [En `localhost`, las cookies no distinguen puertos: iniciar sesión en el 8080 cierra la del 5173, y al revés] → Solo afecta a quien usa los dos a la vez.
- [La imagen de la API ocupa cerca de 1 GB en disco, sobre todo por Prisma y la caché de npm] → La caché se quita (decisión 2). El resto se acepta para una demostración.
- [El registro dice «API escuchando en http://localhost:3000», que desde fuera no abre] → Es cierto dentro del contenedor. El README indica la dirección correcta, y no se cambia la API por un texto.
- [La primera construcción necesita internet] → Inevitable: descarga imágenes y dependencias.

## Migration Plan

1. Quien ya tenía `db` encendida con la configuración anterior ejecuta antes `docker compose down`, sin `-v`. Si no, Docker vuelve a crear el contenedor y puede fallar con «ports are not available»: todavía no soltó el 5432. En ese caso se repite el comando, a veces más de una vez. En un clon nuevo no ocurre. El volumen no se toca.
2. Para volver atrás basta con revertir los archivos: no hay migraciones nuevas ni cambios en los datos.
