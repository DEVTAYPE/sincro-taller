# Design

## Context

Motivación en proposal.md; comportamiento en `specs/`. Condicionan el diseño:

- Node ejecuta los `.ts` de la API borrando los tipos (`erasableSyntaxOnly`, imports con `.ts`), y `tsc` los compila para producción. El cliente de Prisma debe funcionar de las dos formas.
- `crearApp()` no abre puertos y cada prueba crea su propia app.
- `docker-compose.yml` ya ofrece PostgreSQL 17 con la base `sincro_taller`.
- Claude no puede leer ni editar `apps/api/.env`; lo crea Desarrollador (taypedev).

Antes de escribir este plan se probó, fuera del repositorio, un prototipo con Prisma 7.10.1, TypeScript 6.0.3 y PostgreSQL 17: generar el cliente sin `DATABASE_URL`, migrar, compilar, ejecutar el `.ts` y el `.js`, y guardar una sesión en la tabla `Sesion`. Todo funcionó.

## Goals / Non-Goals

**Goals:**

- Que las rutas de pedidos solo tengan que agregar `requiereAuth`, `validar(esquema)` y su lógica.
- Que las pruebas no puedan tocar la base de desarrollo.
- Que `build`, `typecheck` y `lint` funcionen en un clon limpio, sin `.env` ni base de datos.

**Non-Goals:**

- Ejecutar migraciones y semilla dentro de `docker compose up`: se resuelve con los Dockerfiles.
- Índices para filtros y búsqueda de pedidos: se deciden con sus consultas.

## Decisions

### 1. Prisma 7.10.1 fijo, no 8

`npm install prisma` trae hoy la 8.0.1, pero `@prisma/client` sigue en 7.10.1: instalar ambos sin versión mezcla dos generaciones. Prisma 8 cambia de modelo (contratos y paquetes `@prisma/orm-*`) y su versión estable es muy reciente. Se fijan `prisma`, `@prisma/client` y `@prisma/adapter-pg` en `7.10.1` exacto, para que las tres avancen juntas, y se consulta la documentación de esa versión. *Alternativa:* Prisma 8; más actual, pero con menos ejemplos y más riesgo para un MVP.

Consecuencias de la versión 7:

- El cliente usa el generador `prisma-client` y se escribe en `src/generado`, fuera de git y de ESLint. Con `importFileExtension = "ts"`, Node lo ejecuta y `tsc` lo compila.
- La conexión se hace con `@prisma/adapter-pg` sobre `pg`; la URL va en `prisma.config.ts`, no en el esquema.
- Prisma no carga `.env` por su cuenta (ver decisión 7).

Como el cliente no se versiona, los scripts `dev`, `build`, `typecheck` y `test` de la API ejecutan antes `prisma generate`.

### 2. Modelo de datos

Los campos son los de `docs/sincro-taller-2-modelo-datos.excalidraw`. Precisiones:

- `Usuario.id` y `Pedido.id`: `uuid`. `Usuario.email`: único y guardado en minúsculas.
- `Pedido.fechaEntrega`: `DATE`, sin hora, para que la zona horaria no la mueva de día.
- `Pedido.medidas`: `jsonb`. `notas` es opcional. `estado` empieza en `PENDIENTE`.
- `Pedido.tokenSeguimiento`: único y **sin valor por defecto**, de modo que crear un pedido sin token no compile. Lo genera una función con 32 bytes de `crypto.randomBytes` en `base64url`; la usan la semilla ahora y `POST /api/pedidos` después.
- El saldo no es una columna. La regla adelanto ≤ total queda en Zod, como indica el diagrama; no se duplica con un `CHECK`.

### 3. Sesiones con `connect-pg-simple`

Es un almacén de `express-session` que usa `pg`. Exige las columnas `sid`, `sess` y `expire`, así que el modelo conserva los nombres del diagrama y los traduce: `datos @map("sess")` y `expira @map("expire")`, con `tableName: "Sesion"`. `expira` usa `timestamptz` para no depender de la zona horaria del servidor.

`createTableIfMissing` queda en `false`: la tabla la crea la migración. El almacén borra solo las sesiones vencidas. Prisma y el almacén comparten un único `pg.Pool`.

*Alternativas:* `@quixo3/prisma-session-store`, que impone otras columnas y depende del cliente generado; o un almacén propio, que habría que mantener y probar.

### 4. Ciclo de la sesión

- `resave: false` y `saveUninitialized: false`: quien no inicia sesión no recibe cookie ni ocupa una fila.
- Login: `regenerate` → guardar `usuarioId` → `save` → responder. Regenerar evita la fijación de sesión; esperar a `save` evita que la petición siguiente llegue antes que la fila.
- En la sesión solo va `usuarioId`. `/me` consulta el usuario, así que refleja cambios y detecta un taller eliminado.
- Logout: `destroy` y borrar la cookie con sus mismos atributos.
- La cookie dura 7 días desde el inicio de sesión. Es un supuesto: el requisito no fija la duración.

Si el correo no existe, se compara la contraseña con un hash fijo de igual costo. Así el tiempo de respuesta no revela qué correos están registrados. Costo de bcrypt: 10.

### 5. Middlewares y errores

Orden en `crearApp`: `/api/salud` → JSON → sesión → rutas → 404 → `manejoErrores`. Salud va antes de la sesión para no depender de la base de datos.

- `requiereAuth`: exige `usuarioId` en la sesión o lanza un 401.
- `validar(esquema)`: usa `safeParse` y reemplaza `req.body` por el resultado ya normalizado. Un cuerpo ausente se trata como `{}`, para devolver mensajes por campo. Si un campo tiene varios fallos, se envía el primero.
- `manejoErrores`: único lugar que escribe respuestas de error. Una clase `ErrorHttp` lleva código, mensaje y errores por campo. El JSON mal formado se convierte en 400, y lo desconocido se registra y se responde como 500 genérico.

Express 5 envía a `manejoErrores` los rechazos de funciones `async`, sin envoltorios.

En `packages/schemas` van `loginSchema`, el contrato del usuario de la sesión y el de la respuesta de error. La web usará los tres. `loginSchema` recorta el correo y lo pasa a minúsculas; la contraseña no se modifica ni se le exige longitud, porque esa regla corresponde al registro.

### 6. Dependencias por parámetro

`crearApp` recibe el cliente de Prisma, el almacén de sesiones y la configuración de la cookie. `servidor.ts` los construye y los cierra. Las pruebas pasan los suyos, sin variables globales ni simulación de módulos.

### 7. Configuración

`apps/api/.env` se carga con lo que ya ofrece Node (`--env-file-if-exists` y `process.loadEnvFile`), sin `dotenv`.

| Variable | Uso |
| --- | --- |
| `DATABASE_URL` | Base de desarrollo |
| `DATABASE_URL_TEST` | Base de pruebas; su nombre termina en `_test` |
| `SESSION_SECRET` | Firma de la cookie |
| `COOKIE_SECURE` | `true` o `false`; por defecto `false` |
| `PORT` | Puerto de la API; por defecto 3000 |

La API no arranca si falta `DATABASE_URL` o `SESSION_SECRET`, o si `COOKIE_SECURE` tiene otro valor, y dice cuál es el problema sin mostrar su contenido.

### 8. Semilla que crea lo que falta

Los registros tienen identificadores fijos y se insertan solo si no existen. Repetirla no duplica ni pisa cambios, algo importante cuando corra en cada `docker compose up`. *Alternativa:* borrar y volver a crear; deja siempre el estado inicial, pero elimina el trabajo de quien esté probando.

Reparto: 15 pedidos para el primer taller (3 por estado) y 10 para el segundo (2 por estado). Las fechas de entrega son relativas al día de la carga. La semilla vive en `src`, para que se revise con `typecheck` y se compile con la API.

### 9. Base de pruebas separada

La preparación global de Vitest aplica `migrate deploy` sobre `DATABASE_URL_TEST`; Prisma crea la base si no existe. Antes comprueba que la variable exista, que el nombre termine en `_test` y que no sea la misma base que `DATABASE_URL`; si no, aborta. Las pruebas vacían las tablas entre casos y los archivos se ejecutan en serie, porque comparten la base. *Alternativa:* simular Prisma; no probaría la sesión guardada ni las migraciones.

La prueba de datos inválidos no necesita base de datos y se escribe antes que `validar`, porque el punto 2 del núcleo pide empezar por la prueba. Las demás van en el grupo 3.

## Risks / Trade-offs

- [Prisma 7 deja de ser la versión principal] → Versión fija; migrar a la 8 es un cambio aparte.
- [`COOKIE_SECURE=true` sobre HTTP, o detrás de un proxy sin `trust proxy`: la cookie no se envía y el login parece fallar] → Documentarlo en `.env.example`; `trust proxy` se decide con los Dockerfiles.
- [Sin límite de intentos de login] → Aceptado en el MVP; bcrypt encarece cada intento.
- [Credenciales de ejemplo públicas en el repositorio] → Son solo para demostración; la semilla se ejecuta a mano y no al arrancar la API.
- [`npm run test` exige PostgreSQL encendido] → La preparación falla con un mensaje que indica el comando para levantarlo.

## Migration Plan

1. `docker compose up -d db` y crear `apps/api/.env` a partir de `.env.example`.
2. `npm run db:migrar` y `npm run db:semilla`.

No hay datos previos. Para volver atrás se revierte el código y se elimina la base de desarrollo.
