# Sincro Taller

App para talleres de costura a medida: cada pedido vive en una ficha con medidas,
estado, adelanto y un enlace de seguimiento para el cliente. Es un MVP para un reto
técnico: núcleo completo en una función pequeña antes que muchas pantallas.

## Entorno

- Windows nativo con PowerShell. No uses comandos exclusivos de bash en los scripts de npm.
- Docker Desktop. Al final, todo debe levantar con `docker compose up`.

## Stack

- Monorepo con npm workspaces: `apps/web`, `apps/api`, `packages/schemas`, `e2e`
- Web: React, Vite, React Router, TanStack Query
- API: Express, Prisma, PostgreSQL
- Validación: Zod, solo en `packages/schemas`
- Pruebas: Vitest, MSW, Supertest, Playwright

## Reglas

- TypeScript estricto. Prohibido `any` explícito y `@ts-ignore`.
- Los esquemas y mensajes de validación se definen una sola vez, en `packages/schemas`.
- Dinero en céntimos, como entero.
- No agregues dependencias ni funciones fuera de la tarea sin preguntar.
- No hagas commits: los hace "Desarrollador (taypedev)" después de leer el diff.
- Explica el porqué de las decisiones no evidentes.

## Idioma y nombres

| En inglés | En español |
| --- | --- |
| Archivos, carpetas, identificadores y scripts de npm | Textos de interfaz y mensajes de error, también los de consola |
| Contrato HTTP: rutas de la API, campos JSON, parámetros, encabezados y cookie | Rutas que ve el usuario en el navegador: `/pedidos`, `/seguimiento/:token` |
| Tablas, columnas, estados y claves de las medidas | Datos de ejemplo: prendas, notas y nombres |
| Nombres técnicos dentro de los diagramas | Comentarios, descripciones de pruebas, `docs/` y OpenSpec |

- Un estado viaja y se guarda como código (`CUTTING`); la web muestra su texto («En corte»).
- Los parámetros de la URL de la web se llaman igual que los de la API, para pasarlos sin
  traducir: `/pedidos?status=&q=&page=`.
- Archivos y carpetas van en minúsculas y con guiones, también los componentes:
  `health-page.tsx` exporta `HealthPage`. Se aceptan sufijos con punto (`.test.ts`, `.config.ts`).
- Excepciones: `CLAUDE.md`, `IA-LOG.md`, `Dockerfile`, los hooks y agentes de `.claude/`, el código
  generado y las carpetas de migraciones, cuyo nombre pone Prisma.
- ESLint vigila los nombres de archivo y los imports entre capas. El idioma no lo distingue:
  se revisa en el diff con el glosario.

## Glosario

Una sola traducción por término.

| Término | En el código |
| --- | --- |
| Taller que inicia sesión | `User`; su nombre es `workshopName` |
| Pedido | `Order` |
| Ficha: la pantalla con los datos de un pedido | `OrderPage`, `OrderSheet` |
| Cliente | `customerName`, `customerPhone` |
| Prenda, medidas, notas | `garment`, `measurements`, `notes` |
| Fecha de entrega | `dueDate` |
| Total, adelanto, saldo (en céntimos) | `totalCents`, `depositCents`, `balanceCents` |
| Total y adelanto en soles, como texto: lo que envía el formulario | `total`, `deposit` |
| Seguimiento | `tracking`, `trackingToken` |
| Estado | `status`, de tipo `OrderStatus` |
| PENDIENTE, EN_CORTE, EN_PRUEBA, LISTO, ENTREGADO | `PENDING`, `CUTTING`, `FITTING`, `READY`, `DELIVERED` |
| Busto, cintura, cadera, largo, cuello | `bust`, `waist`, `hips`, `length`, `neck` |
| Pecho, hombro, manga, tiro | `chest`, `shoulder`, `sleeve`, `rise` |
| Aviso | `notice` |
| Fallo: un cambio que no se hizo, con el mensaje que lo explica | `failure`, `OrderFailure`, `SaveFailure` |
| Semilla | `seed` |
| Modo prueba: la web muestra la casilla que provoca un fallo | `VITE_TEST_MODE`, `isTestMode` |
| Fallo simulado | `simulateFailure`, `X-Simulate-Failure`, `ALLOW_SIMULATED_FAILURE` |

## Capas de la API

En `apps/api/src`, los imports van en un solo sentido: `http → application → domain` e
`infrastructure → application`.

| Carpeta | Qué contiene | No puede importar |
| --- | --- | --- |
| `http/` | `routes/`, `controllers/` y `middlewares/`: traduce entre HTTP y los servicios | `infrastructure`, Prisma ni `pg` |
| `application/` | Servicios con los casos de uso y, en `ports/`, lo que necesitan de la base | `http`, `infrastructure`, Express, Prisma ni `pg` |
| `domain/` | Tipos, errores y reglas puras | Las otras tres capas, Express, Prisma ni `pg` |
| `infrastructure/` | Lo que toca la base: repositorios que implementan los ports, sesiones y semilla | `http` |

- En la raíz quedan el arranque (`server.ts`, `app.ts`) y `config.ts`, que reúne opciones de
  varias capas. Las ayudas de las pruebas van en `testing/`.
- «Service» y «application» son la misma capa: los servicios viven en `application/`.
- Ports solo para la persistencia. bcrypt se usa directamente: su port tendría una única
  implementación y ninguna prueba la reemplazaría.
- Funciones y no clases: `createAuthService({ users })`. Node ejecuta los `.ts` borrando los
  tipos y no admite `constructor(private x)`.
- El servicio no conoce HTTP: lanza `InvalidCredentialsError`, y `error-handler.ts` decide que
  es un 401. La falta de sesión sí es asunto de HTTP y lanza un `HttpError`.
- `createApp` recibe los repositorios ya construidos y arma servicios y controladores.
- El controlador declara el tipo del cuerpo y la ruta lo llama desde una función,
  `(req, res) => controller.login(req, res)`: si valida con otro esquema, no compila.
- Todo método del repositorio de pedidos recibe `userId` en un objeto y lo desestructura en el
  parámetro: `findById: ({ userId, id }) => …`. Llamarlo sin el taller no compila, y si la
  consulta no lo usa, falla el lint. Que filtre bien lo demuestra una prueba con dos talleres.
  Solo el seguimiento público, que no tiene sesión, busca por su token.

## Capas de la web

| Carpeta de `apps/web/src` | Qué contiene |
| --- | --- |
| `ui/atoms/` | Botón, campo de texto |
| `ui/molecules/` | Campo con su etiqueta y su error |
| `ui/organisms/` | Formulario de login, lista de pedidos |
| `ui/templates/` | Disposición de una página |
| `ui/pages/` | Lee la URL y decide qué se muestra |
| `application/` | Hooks de TanStack Query |
| `domain/` | Reglas puras y texto de cada estado |
| `infrastructure/` | Llamadas a la API, que comprueban la respuesta con el esquema compartido |

- `ui` no importa `infrastructure`. Además, `atoms`, `molecules` y `templates` solo reciben
  props: tampoco importan `application`. No se prohíbe nada más: la web es más permisiva que la API.
- Sin ports: en las pruebas, MSW reemplaza la red, así que un hook puede importar directamente
  su llamada a la API.
- En la raíz quedan `main.tsx`, que monta la aplicación; `app.tsx`, con las rutas y los
  proveedores, que también usan las pruebas; y `styles.css`. Las ayudas de las pruebas van en
  `testing/`.
- Cada carpeta nace con su primer archivo: no se crean vacías.

## Decisiones del dominio

- Estados: PENDING → CUTTING → FITTING → READY → DELIVERED. Solo se avanza al siguiente.
- Las medidas se guardan como JSON validado con Zod.
- Los datos del cliente van dentro del pedido; no hay tabla de clientes.
- El adelanto no puede superar el total. Saldo = total − adelanto: se calcula, no se guarda.
- Cada pedido pertenece a un taller. Un taller nunca ve pedidos de otro.
- Sesión en cookie httpOnly. Contraseñas con bcrypt. Sin registro en el MVP: usuario de ejemplo.
- `/seguimiento/:token` es pública y de solo lectura. La API devuelve únicamente prenda,
  estado, fecha de entrega y saldo. Nunca medidas, teléfono ni notas.
- El token de seguimiento es aleatorio y no se deriva del id.

## Núcleo obligatorio

1. TypeScript estricto en cliente y servidor.
2. Mismo esquema en formulario y API, con el mismo mensaje de error.
3. Cambio de estado optimista, con reversión y aviso. El fallo se provoca con `X-Simulate-Failure`.
4. Filtros y página en la URL. Filtro y página crean historial; cada tecla de búsqueda no.
5. La búsqueda descarta respuestas viejas, con prueba de respuestas en desorden.
6. Estados de carga, error y vacío en toda vista que pide datos.
7. Flujo principal solo con teclado, foco visible y etiquetas en los campos.
8. Prueba E2E del flujo principal y arranque con un comando.

## Forma de trabajo

- Un cambio de OpenSpec a la vez, y un grupo de tareas a la vez. Detente al terminar cada grupo.
- En los puntos 2, 3 y 5, escribe primero la prueba.
- Antes de dar algo por terminado, ejecuta typecheck, lint y test cuando existan.
- Las correcciones que haga "Desarrollador (taypedev)" se anotan en `docs/IA-LOG.md`.
