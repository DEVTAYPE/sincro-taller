# Design

## Context

Motivación en proposal.md; comportamiento en `specs/`. Condicionan el diseño:

- Son unas 1300 líneas. La API tiene 32 pruebas en 5 archivos y todas pasan; la web no tiene ninguna.
- Node ejecuta los `.ts` de la API borrando los tipos (`erasableSyntaxOnly`): no admite `constructor(private x)`.
- La base nunca se desplegó y solo tiene datos de la semilla.
- Claude no puede leer ni editar `apps/api/.env`. No hace falta: sus variables ya están en inglés.

Antes de escribir este plan se probó, fuera del repositorio, un prototipo con Prisma 7.10.1 y PostgreSQL 17: el modelo en inglés desde una base vacía, el login repartido en capas con su sesión en la tabla `Session`, las reglas de ESLint y el ancho de los textos nuevos en los diagramas. Todo funcionó.

## Goals / Non-Goals

**Goals:**

- Que un archivo mal nombrado o un import que cruza capas haga fallar `npm run lint`.
- Que los pedidos se agreguen sin volver a decidir dónde va cada cosa.
- Que cada grupo deje el proyecto funcionando y con un diff que se pueda leer.

**Non-Goals:**

- Dibujar las capas en los diagramas: quedan descritas en `CLAUDE.md`.
- Renombrar los archivos de `docs/` o las capacidades de OpenSpec: son documentación, y los cambios archivados los citan.
- Crear carpetas o componentes por adelantado: cada uno nace con su primer archivo.

## Decisions

### 1. Qué va en inglés y qué en español

| En inglés | En español |
| --- | --- |
| Archivos, carpetas, identificadores y scripts de npm | Textos de interfaz y mensajes de error, también los de consola |
| Contrato HTTP: rutas de la API, campos JSON, parámetros, encabezados y cookie | Rutas que ve el usuario en el navegador: `/pedidos`, `/seguimiento/:token` |
| Tablas, columnas, estados y claves de las medidas | Datos de ejemplo: prendas, notas y nombres |
| Nombres técnicos dentro de los diagramas | Comentarios, descripciones de pruebas, `docs/` y OpenSpec |

- El contrato también cambia: si quedara en español, cada capa tendría que traducir `nombreTaller` a `workshopName`, y la mezcla volvería por ahí.
- Un estado viaja y se guarda como código (`CUTTING`), y la web muestra su texto («En corte»).
- Los parámetros de la URL de la web se llaman igual que los de la API (`/pedidos?status=&q=&page=`), para pasarlos sin traducir. `page` ya estaba en inglés.

### 2. Glosario

Una sola traducción por término. La misma tabla va en `CLAUDE.md`.

| Término | En el código |
| --- | --- |
| Taller que inicia sesión | `User`; su nombre es `workshopName` |
| Pedido | `Order` |
| Cliente | `customerName`, `customerPhone` |
| Prenda, medidas, notas | `garment`, `measurements`, `notes` |
| Fecha de entrega | `dueDate` |
| Total, adelanto, saldo (en céntimos) | `totalCents`, `depositCents`, `balanceCents` |
| Seguimiento | `tracking`, `trackingToken` |
| Estado | `status`, de tipo `OrderStatus` |
| PENDIENTE, EN_CORTE, EN_PRUEBA, LISTO, ENTREGADO | `PENDING`, `CUTTING`, `FITTING`, `READY`, `DELIVERED` |
| Busto, cintura, cadera, largo, cuello | `bust`, `waist`, `hips`, `length`, `neck` |
| Pecho, hombro, manga, tiro | `chest`, `shoulder`, `sleeve`, `rise` |
| Semilla | `seed` |

Nombres que ya se usan en varios archivos:

- **API**: `createApp`, `readConfig`, `createConnection`, `createAuthRouter`, `validate`, `requireAuth`, `getUserId`, `createSessionMiddleware`, `createSessionStore`, `CookieConfig`, `HttpError` (`statusCode`, `errors`), `errorHandler`, `notFoundHandler`, `generateTrackingToken`, `seedDatabase`.
- **Esquemas**: `healthResponseSchema`, `sessionUserSchema`, `errorResponseSchema`, con sus tipos `HealthResponse`, `SessionUser` y `ErrorResponse`; `LoginInput` y `Schema<T>`.
- **Web**: `HealthPage`, `HealthStatus`, `useHealth`, `fetchHealth`.

### 3. Archivos en minúsculas y con guiones

También los componentes: `health-page.tsx` exporta `HealthPage`. Se aceptan sufijos con punto (`.test.ts`, `.config.ts`). Quedan fuera `CLAUDE.md`, `IA-LOG.md`, los hooks y agentes de `.claude/`, el código generado y las carpetas de migraciones, cuyo nombre pone Prisma.

| Hoy, en `apps/api/src` | Queda en |
| --- | --- |
| `servidor.ts` | `server.ts` |
| `configuracion.ts` y su prueba | `config.ts` |
| `rutas/auth.ts` y su prueba | `http/routes/auth-routes.ts` |
| `errores.ts` y su prueba | `http/middlewares/error-handler.ts` |
| `validar.ts` | `http/middlewares/validate.ts` |
| `sesion.ts` | `http/middlewares/session.ts` |
| `tokenSeguimiento.ts` | `domain/tracking-token.ts` |
| `conexion.ts` | `infrastructure/database/connection.ts` |
| `generado/` | `infrastructure/database/generated/` |
| `semilla/datos.ts` | `infrastructure/database/seed/example-workshops.ts` |
| `semilla/sembrar.ts` y su prueba | `infrastructure/database/seed/seed.ts` |
| `semilla/ejecutar.ts` | `infrastructure/database/seed/run-seed.ts` |
| `pruebas/prepararBase.ts` | `testing/prepare-database.ts` |
| `pruebas/crearAppConBase.ts` | `testing/create-app-with-database.ts` |
| `pruebas/crearAppSinBase.ts` | `testing/create-app-without-database.ts` |
| `pruebas/abrirPostgresMudo.ts` | `testing/open-silent-postgres.ts` |

| Hoy, en `apps/web/src` | Queda en |
| --- | --- |
| `PaginaSalud.tsx` | `ui/pages/health-page.tsx` |
| `consultarSalud.ts` | `infrastructure/health-api.ts` |

`app.ts`, `app.test.ts`, `main.tsx` y `packages/schemas/src/index.ts` conservan su lugar.

### 4. Capas de la API

```
apps/api/src/
  server.ts  app.ts  config.ts    arranque: construye y conecta las piezas
  http/
    routes/        auth-routes.ts
    controllers/   auth-controller.ts  health-controller.ts
    middlewares/   session.ts  require-auth.ts  validate.ts  error-handler.ts
    http-error.ts
  application/
    auth-service.ts
    ports/         user-repository.ts
  domain/          user.ts  errors.ts  tracking-token.ts
  infrastructure/
    database/      connection.ts  prisma-user-repository.ts  session-store.ts
                   generated/  seed/
  testing/         ayudas de las pruebas

  http --> application --> domain
                ^
                |
          infrastructure
```

| Capa | Qué hace | No puede importar |
| --- | --- | --- |
| `domain` | Tipos y reglas puras | Las otras tres capas, Express, Prisma ni `pg` |
| `application` | Casos de uso; declara los ports que necesita | `http`, `infrastructure`, Express, Prisma ni `pg` |
| `http` | Traduce entre HTTP y los servicios | `infrastructure`, Prisma ni `pg` |
| `infrastructure` | Implementa los ports | `http` |

- **«Service» y «application» son la misma capa**: los servicios viven en `application`.
- **Ports solo para la persistencia.** `auth-service.ts` usa bcrypt directamente: un port tendría una única implementación y ninguna prueba la reemplazaría.
- **Funciones y no clases**: `createAuthService({ users })`, como el `createApp` actual y sin chocar con `erasableSyntaxOnly`.
- **El servicio no conoce HTTP.** Lanza `InvalidCredentialsError`, y `error-handler.ts` decide que es un 401. «Debes iniciar sesión» sigue siendo un `HttpError`, porque la sesión sí es asunto de HTTP.
- **`createApp` recibe `{ users, sessionStore, cookie }`** en vez del cliente de Prisma. Arma los servicios y controladores; `server.ts` y las ayudas de prueba construyen los repositorios.
- **El controlador declara el tipo del cuerpo** (`Request<Request["params"], SessionUser, LoginInput>`) y la ruta lo llama desde una función, `(req, res) => controller.login(req, res)`. Si valida con otro esquema, no compila. Pasar `controller.login` directamente acepta un esquema al que le faltan campos: se vio al aplicar el grupo 5, porque el prototipo solo probó uno totalmente distinto.
- **`config.ts` queda en la raíz** porque reúne opciones de varias capas.

Para los pedidos se fija una regla: todo método de su repositorio recibe `userId` en un objeto y lo desestructura en el parámetro, `findById: ({ userId, id }) => …`. El compilador detecta que se llame sin el taller, pero no que la consulta lo ignore. Con parámetros sueltos, `(userId, id)`, ignorarlo pasa `typecheck` y `lint`; desestructurado, falla el lint. Que filtre bien lo demuestra una prueba con dos talleres. La única excepción es el seguimiento, que la arquitectura define como público: no tiene sesión y busca por su token. Lo confirmó Desarrollador (taypedev).

*Alternativa:* una carpeta por función (`modules/auth/`, `modules/orders/`) con sus capas dentro. Conviene con muchas funciones; aquí serían tres módulos con cuatro carpetas cada uno.

### 5. Capas de la web

```
apps/web/src/
  main.tsx                        arranque
  ui/
    atoms/ molecules/ templates/  solo reciben props
    organisms/ pages/             pueden usar application
  application/                    hooks de TanStack Query
  domain/                         reglas puras y texto de cada estado
  infrastructure/                 llamadas a la API, validadas con Zod
```

| Nivel | Ejemplo en esta aplicación |
| --- | --- |
| `atoms` | Botón, campo de texto |
| `molecules` | Campo con su etiqueta y su error |
| `organisms` | Formulario de login, lista de pedidos |
| `templates` | Disposición de una página |
| `pages` | Lee la URL y decide qué se muestra |

Este cambio reparte lo que existe: `ui/pages/health-page.tsx`, `ui/organisms/health-status.tsx`, `application/use-health.ts` e `infrastructure/health-api.ts`.

Aquí no hay ports. En las pruebas, MSW reemplaza la red, así que un hook puede importar directamente su llamada a la API.

ESLint solo protege `ui`. Prohibir también las direcciones contrarias entre las demás capas, como en la API, se descartó: Desarrollador (taypedev) prefiere que el frontend sea un poco permisivo.

### 6. ESLint vigila nombres y capas

- Una regla propia, escrita en `eslint.config.js`, revisa cada parte de la ruta del archivo.
- `no-restricted-imports`, incluida en ESLint, aplica las prohibiciones de las decisiones 4 y 5. Si dos bloques coinciden con un archivo, el último reemplaza al anterior: el de `atoms`, `molecules` y `templates` va después del de `ui` y repite su prohibición.

*Alternativas:* `eslint-plugin-check-file` o `eslint-plugin-boundaries`; hacen lo mismo, pero agregan dependencias para unas 30 líneas.

ESLint no distingue el idioma. Eso se revisa en el diff con el glosario.

### 7. La base empieza de cero

Se borran la migración `20261225221119_inicial` y el volumen de desarrollo, y `prisma migrate dev --name init` crea una única migración en inglés. Lo decidió Desarrollador (taypedev): todos los datos son de prueba. *Alternativa:* una migración que renombre; conserva los datos, pero deja dos migraciones para describir un modelo que nunca se desplegó.

Borrar el volumen es obligatorio, no solo cómodo. En el prototipo, aplicar la migración nueva sobre la base anterior terminó con código 0 y dejó las tablas viejas junto a las nuevas, sin avisar. El volumen contiene también la base de pruebas, que se vuelve a crear sola con `npm run test`.

`Session` conserva las columnas `sess` y `expire`, que exige `connect-pg-simple`; en el modelo son `data` y `expiresAt`.

### 8. Primero los nombres, después las capas

- El grupo 1 solo mueve archivos y corrige rutas: git los reconoce como renombrados y el diff es corto.
- Los archivos nuevos de las capas nacen con su nombre definitivo.
- Donde cambia el contrato (grupos 3 y 4) se cambia primero la prueba y se comprueba que falla. En los demás, las pruebas no cambian lo que esperan: eso demuestra que nada se rompió.
- Entre los grupos 3 y 4, la respuesta de sesión toma `workshopName` de la columna `nombreTaller`. Es una línea que el grupo 4 elimina.

### 9. Diagramas

Se cambia el texto directamente en el JSON, sin volver a generarlo: el archivo tiene su propio formato y todo el diff se llenaría de ruido. En cada texto se actualizan `text`, `originalText` y `width`, y también `x` si está centrado. El ancho es la línea más larga × tamaño × 0,62 si la letra es de ancho fijo (`fontFamily` 3), o × 0,56 en las demás; esa fórmula reproduce los anchos actuales de los tres archivos.

Conservan su nombre las rutas de la web, como `/pedidos/nuevo` y `/seguimiento/:token`.

## Risks / Trade-offs

- [Borrar el volumen no se puede deshacer] → Autorizado. Justo antes se vuelve a comprobar que solo están las bases del proyecto con datos de la semilla; si aparece otra cosa, se pregunta.
- [Otra copia del proyecto con el volumen anterior quedaría con tablas de ambos idiomas, sin error] → El plan de migración empieza por borrarlo.
- [La web no tiene pruebas] → La página de salud se revisa en el navegador, con la API encendida y apagada, en los grupos 3 y 6.
- [`src/generado` deja de estar ignorado y entraría en lint y typecheck] → Se borra, junto con `dist`, en la misma tarea que mueve la salida de Prisma.
- [El enunciado del reto podría pedir `X-Simular-Fallo` literalmente; no está en el repositorio] → Se eligió inglés, y Desarrollador (taypedev) lo confirmó como parte de la mejora del estándar. Aún no hay código que lo use: volver atrás sería cambiar un texto.
- [Hoy hay más carpetas que lógica] → Aceptado: los pedidos las llenarán. No se crean capas vacías ni ports sin uso.

## Migration Plan

1. Detener la API y ejecutar `docker compose down -v`, que borra solo el volumen de este proyecto.
2. `docker compose up -d --wait db`, `npm run db:migrate` y `npm run db:seed`.
3. Volver a iniciar sesión: la cookie cambia de nombre.

Para volver atrás se revierte el código y se repiten los pasos con los comandos anteriores.
