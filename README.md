# Sincro Taller

App web para talleres de costura a medida. Cada pedido vive en una ficha con las medidas, la fecha de entrega, el estado, el adelanto y el saldo. El cliente sigue su prenda desde un enlace, sin crear una cuenta.

**Qué problema resuelve.** Los talleres pequeños y las modistas independientes suelen llevar sus pedidos entre cuadernos, fotos de WhatsApp y hojas de cálculo. Así se pierden medidas, se olvidan adelantos y el cliente tiene que llamar para saber cómo va su prenda.

Sincro Taller reúne todo en una ficha por pedido y le da al cliente un enlace con el avance y el saldo. No busca ser un ERP: cubre solo el recorrido de un pedido, desde que se recibe hasta que se entrega.

Cómo se usa, paso a paso y con imágenes: [MANUAL.md](MANUAL.md).

## Levantarlo

Solo hace falta Docker Desktop encendido. Desde la raíz del repositorio:

```powershell
docker compose up
```

La primera vez construye las imágenes y puede tardar unos minutos. Después, abre <http://localhost:8080> e ingresa con un taller de ejemplo:

| Taller | Correo | Contraseña |
| --- | --- | --- |
| Taller Rosa | `rosa@taller.test` | `costura-rosa-2026` |
| Sastrería Manuel | `manuel@taller.test` | `costura-manuel-2026` |

| Para | Comando |
| --- | --- |
| Detener, sin perder los datos | `Ctrl+C` o `docker compose down` |
| Aplicar cambios del código | `docker compose up --build` |
| Empezar de cero. Borra todos los datos, **también los de desarrollo** | `docker compose down -v` |

- La dirección con el puerto 3000 que aparece en el registro es interna: desde el navegador se usa la del 8080.
- Si Docker avisa que el 8080 o el 5432 está ocupado, cierra el programa que lo usa. En el 5432 suele ser un PostgreSQL instalado en la computadora.
- Cada arranque crea los datos de ejemplo que falten: un pedido de ejemplo eliminado reaparece, con otro enlace de seguimiento.
- Las contraseñas y los secretos de `docker-compose.yml` son públicos: sirven para probar, no para producción.

### Desarrollo

Hacen falta Node.js 22.22.2 o superior y Docker Desktop. En PowerShell, desde la raíz:

```powershell
npm install
Copy-Item apps/api/.env.example apps/api/.env
```

Completa `SESSION_SECRET` en `apps/api/.env`; el propio archivo explica cómo generarlo. Después:

```powershell
docker compose up -d db
npm run db:migrate
npm run db:seed
npm run dev
```

La web queda en <http://localhost:5173>, con los mismos talleres de ejemplo. Comparte la base con la aplicación de Docker, pero no la sesión: ingresar en una cierra la de la otra.

### Pruebas

| Comando | Qué hace |
| --- | --- |
| `npm test` | Pruebas de los esquemas, la API y la web. Las de la API necesitan la base encendida y usan una propia, `sincro_taller_test` |
| `npm run test:e2e` | Recorre la aplicación completa en Chromium, sin respuestas simuladas |
| `npm run typecheck` y `npm run lint` | Revisan los tipos y las reglas del código |
| `npm run capturas` | Vuelve a tomar las imágenes de `MANUAL.md`. No se ejecuta a la vez que `npm run test:e2e`: usan los mismos puertos |

Las E2E necesitan la base encendida y, una sola vez, instalar el navegador:

```powershell
npx playwright install chromium
```

Levantan su propia API y su propia web en los puertos 3100 y 5273, y crean de nuevo su base, `sincro_taller_e2e`, en cada ejecución: no tocan tus datos. Si una falla, la consola muestra el comando que abre su registro paso a paso; se ejecuta desde `e2e/`.

Todo se probó solo en Windows 11. En macOS y Linux no se ha comprobado.

## Alcance

**Incluye:**

- Inicio de sesión, con los pedidos de cada taller separados.
- Listado con filtro por estado, búsqueda por cliente y páginas de 10 pedidos.
- Crear, editar y eliminar pedidos.
- Cinco estados: Pendiente → En corte → En prueba → Listo → Entregado.
- Enlace público de seguimiento, que muestra solo prenda, estado, fecha de entrega y saldo.

**Quedó para después:**

| Función | Qué pasa hoy |
| --- | --- |
| Checklist de insumos | No existe. Lo más cercano son las notas del pedido |
| Tabla de clientes | El nombre y el teléfono se escriben en cada pedido |
| Registro | Solo entran los dos talleres de ejemplo |
| Retroceder estados | La API lo rechaza con un 409 |
| Notificaciones | El taller copia el enlace y lo envía por su cuenta |
| Inventario | No existe |
| Facturación | Se guardan total y adelanto, y se calcula el saldo. No se emiten comprobantes |

Se dejaron fuera para terminar primero el núcleo del reto. Se prefirió una app pequeña que funcione bien ante errores y situaciones distintas, antes que una con más funciones y más frágil.

## Decisiones importantes

| Decisión | Por qué | Qué se sacrifica |
| --- | --- | --- |
| Un solo esquema Zod, en `packages/schemas`, para el formulario y la API | Las reglas y los mensajes se escriben una vez y no pueden diferir | Ese paquete se compila antes que los demás. Los scripts de npm ya lo hacen |
| Solo el cambio de estado es optimista. Crear, editar y eliminar esperan a la API | La ficha responde al instante, y revertir un solo dato es viable | Más código para revertir, y por un momento se ve un estado que quizá no se guarde |
| Los estados solo avanzan de uno en uno | Es una sola regla, y de dos cambios simultáneos solo uno avanza el pedido | Un avance por error no se puede deshacer |
| Los filtros viven solo en la URL | Se pueden compartir, sobreviven a una recarga y funcionan con «Atrás» | El nombre buscado queda en el historial del navegador |
| La búsqueda espera 300 ms y cancela la petición anterior | Al escribir seguido se hace una sola petición | Los resultados tardan 300 ms más |
| Los datos del cliente van dentro del pedido | Una tabla y varias pantallas menos en el MVP | Un cliente frecuente se escribe otra vez, y no tiene historial |
| Las medidas se guardan como JSON validado con Zod | Cada prenda pide medidas distintas | PostgreSQL no comprueba su contenido |
| El dinero son céntimos enteros, y el saldo se calcula | No hay errores de redondeo, y el saldo no puede contradecir al total | Hay que convertir: la API recibe soles y devuelve céntimos |
| La sesión se guarda en PostgreSQL, con una cookie `httpOnly` | JavaScript no puede leer la cookie, y al cerrar la sesión deja de servir | Una consulta más a la base en cada petición con sesión |
| El seguimiento usa un token aleatorio, sin inicio de sesión | El cliente no necesita una cuenta, y un enlace no permite deducir otro | Cualquiera que tenga el enlace puede verlo, hasta que se elimine el pedido |
| La API se divide en capas, y ESLint impide cruzarlas | HTTP, reglas y base de datos no se mezclan | Más archivos por cada operación |

Las reglas de cada capa están en [CLAUDE.md](CLAUDE.md), y las alternativas descartadas, en el `design.md` de cada cambio de [openspec/changes/archive](openspec/changes/archive).

## Los 8 puntos del núcleo

«A mano» supone la aplicación abierta en <http://localhost:8080> con Taller Rosa. F12 abre las herramientas del navegador.

| Punto | Código | Prueba | A mano |
| --- | --- | --- | --- |
| 1. TypeScript estricto | [tsconfig.base.json](tsconfig.base.json), que heredan todos los paquetes, y [eslint.config.js](eslint.config.js) | `npm run typecheck` y `npm run lint` | Escribe `const x: any = 1` en un archivo `.ts`: `npm run lint` falla |
| 2. Mismo esquema y mismo mensaje | [order.ts](packages/schemas/src/order.ts), que usan [order-form.tsx](apps/web/src/ui/organisms/order-form.tsx) y [order-routes.ts](apps/api/src/http/routes/order-routes.ts) | [new-order-page.test.tsx](apps/web/src/ui/pages/new-order-page.test.tsx): «es idéntico si lo detecta el formulario o la API». [order-routes.test.ts](apps/api/src/http/routes/order-routes.test.ts): «responde 400 con el mensaje del esquema» | Envía vacío «Nuevo pedido». Luego ejecuta en la consola el [código de abajo](#comparar-los-mensajes-del-punto-2): la API responde lo mismo |
| 3. Estado optimista con reversión | [use-advance-status.ts](apps/web/src/application/use-advance-status.ts) | [order-status.test.tsx](apps/web/src/ui/pages/order-status.test.tsx): «con un 500 vuelve al estado anterior y aparece el aviso». [simulated-failure.spec.ts](e2e/tests/simulated-failure.spec.ts) | [Provocar el fallo simulado](#provocar-el-fallo-simulado) |
| 4. Filtros y página en la URL | [order-query.ts](apps/web/src/domain/order-query.ts), [status-filter.tsx](apps/web/src/ui/molecules/status-filter.tsx), [pagination.tsx](apps/web/src/ui/molecules/pagination.tsx) y [order-search.tsx](apps/web/src/ui/organisms/order-search.tsx) | [orders-page.test.tsx](apps/web/src/ui/pages/orders-page.test.tsx): «cada letra cambia la URL sin crear historial». [url-filters.spec.ts](e2e/tests/url-filters.spec.ts) | Pulsa «Listo» y busca «mig». Un solo «Atrás» quita las dos cosas |
| 5. La búsqueda descarta respuestas viejas | [use-search-orders.ts](apps/web/src/application/use-search-orders.ts)| La búsqueda cancela la petición anterior y espera 300 ms | Cancelar evita que una respuesta vieja reemplace a la actual. La espera solo reduce peticiones: no garantiza el orden | Los resultados tardan 300 ms más |
| 6. Carga, error y vacío | [loading.tsx](apps/web/src/ui/molecules/loading.tsx), [error-state.tsx](apps/web/src/ui/molecules/error-state.tsx) y [empty-state.tsx](apps/web/src/ui/molecules/empty-state.tsx) | [orders-page.test.tsx](apps/web/src/ui/pages/orders-page.test.tsx): «carga y error» y «listado vacío». También [order-page.test.tsx](apps/web/src/ui/pages/order-page.test.tsx) y [tracking-page.test.tsx](apps/web/src/ui/pages/tracking-page.test.tsx) | Vacío: busca «zzz». Carga: con la conexión lenta, cambia de filtro. Error: en F12 → Red, elige «Sin conexión» y cambia de filtro |
| 7. Solo con teclado | [form-field.tsx](apps/web/src/ui/molecules/form-field.tsx) y `:focus-visible` en [styles.css](apps/web/src/styles.css) | [keyboard.spec.ts](e2e/tests/keyboard.spec.ts) | Crea un pedido y avanza su estado solo con Tab y Enter |
| 8. E2E y arranque con un comando | [docker-compose.yml](docker-compose.yml) y [e2e](e2e) | [main-flow.spec.ts](e2e/tests/main-flow.spec.ts) | `docker compose up` y `npm run test:e2e` |

El punto 7 no se probó con un lector de pantalla real. Los avisos para estos lectores solo se midieron en Chrome.

### Comparar los mensajes del punto 2

Con la sesión iniciada, en la consola del navegador:

```js
fetch("/api/orders", { method: "POST" }).then((r) => r.json()).then(console.log);
```

La API agrega «Revisa las medidas» porque aquí no se envía ese campo. El formulario siempre lo envía, aunque esté vacío.

## Provocar el fallo simulado

Con Docker viene activado:

1. Abre la ficha de un pedido que no esté entregado.
2. Marca «Simular fallo del servidor» y pulsa «Pasar a…». El estado cambia, vuelve al anterior y aparece un aviso.
3. Desmarca la casilla y pulsa otra vez: el pedido avanza.

La casilla agrega el encabezado `X-Simulate-Failure: 1` al cambio de estado, y la API responde un 500 sin tocar el pedido ([simulate-failure.ts](apps/api/src/http/middlewares/simulate-failure.ts)).

Con `npm run dev` viene desactivado. Para activarlo, crea `apps/web/.env` con `Copy-Item apps/web/.env.example apps/web/.env`, cambia estas dos variables y reinicia:

| Archivo | Variable | Qué hace |
| --- | --- | --- |
| `apps/web/.env` | `VITE_TEST_MODE=true` | Muestra la casilla |
| `apps/api/.env` | `ALLOW_SIMULATED_FAILURE=true` | Permite que la API acepte el fallo |

En producción, las dos deben quedar en `false`.

## Uso de IA

| Herramienta | Para qué |
| --- | --- |
| Claude Code, con el modelo Claude Opus 5.6 | Escribir código, pruebas, documentación y diagramas con las reglas de [CLAUDE.md](CLAUDE.md) |
| OpenSpec | Acordar propuesta, diseño, especificación y tareas de cada cambio antes de programarlo: [openspec](openspec) |
| Agentes [revisor-nucleo](.claude/agents/revisor-nucleo.md) y [revisor-a11y](.claude/agents/revisor-a11y.md) | Revisar cada cambio contra su especificación, y la accesibilidad de las pantallas |
| Hooks de [.claude/settings.json](.claude/settings.json) | Pasar ESLint después de cada edición y revisar los tipos al terminar cada turno |
| Claude, en un chat aparte | Planificar las fases, elegir el método de trabajo, hacer la primera versión de los diagramas, de `CLAUDE.md`, de los hooks y de los agentes, redactar los prompts de cada propuesta y revisar el README y el manual |

Los commits que llevan la firma `Co-Authored-By: Claude Opus 5.6` se crearon con Claude Code. Los demás los hizo el desarrollador a mano, aunque también incluyen trabajo hecho con IA.

**Un caso: el debounce de la búsqueda.** La IA hizo que cada letra enviara una petición. Las reemplazadas se cancelaban, pero igual salían: escribir «jorge» rápido hacía 5. El plan dejaba la espera para «si la API lo notara». El desarrollador pidió un debounce, y ahora `useSearchOrders` espera 300 ms. Lo comprueba la prueba «al escribir rápido, la API recibe una sola petición, con el texto completo».

El registro completo de correcciones está en [docs/IA-LOG.md](docs/IA-LOG.md).

## Diagramas y manual

Los diagramas se abren en <https://excalidraw.com>, con la opción de abrir un archivo:

- [Arquitectura](docs/sincro-taller-1-arquitectura.excalidraw): web, API, base de datos y quién usa cada parte.
- [Modelo de datos](docs/sincro-taller-2-modelo-datos.excalidraw): tablas y ciclo de vida de un pedido.
- [Flujos](docs/sincro-taller-3-flujos.excalidraw): login, crear, cambiar estado, buscar y seguimiento.

Manual para quien usa la app en el taller: [MANUAL.md](MANUAL.md).
