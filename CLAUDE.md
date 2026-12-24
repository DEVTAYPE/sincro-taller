# Sincro Taller

App para talleres de costura a medida: cada pedido vive en una ficha con medidas,
estado, adelanto y un enlace de seguimiento para el cliente. Es un MVP para un reto
técnico: núcleo completo en una función pequeña antes que muchas pantallas.

## Entorno

- Windows nativo con PowerShell. No uses comandos exclusivos de bash en los scripts de npm.
- Docker Desktop. Al final, todo debe levantar con `docker compose up`.

## Stack

- Monorepo con npm workspaces: `apps/web`, `apps/api`, `packages/schemas`
- Web: React, Vite, React Router, TanStack Query
- API: Express, Prisma, PostgreSQL
- Validación: Zod, solo en `packages/schemas`
- Pruebas: Vitest, MSW, Supertest, Playwright

## Reglas

- TypeScript estricto. Prohibido `any` explícito y `@ts-ignore`.
- Los esquemas y mensajes de validación se definen una sola vez, en `packages/schemas`.
- Textos de interfaz y mensajes de error en español.
- Dinero en céntimos, como entero.
- No agregues dependencias ni funciones fuera de la tarea sin preguntar.
- No hagas commits: los hace "Desarrollador (taypedev)" después de leer el diff.
- Explica el porqué de las decisiones no evidentes.

## Decisiones del dominio

- Estados: PENDIENTE → EN_CORTE → EN_PRUEBA → LISTO → ENTREGADO. Solo se avanza al siguiente.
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
3. Cambio de estado optimista, con reversión y aviso. El fallo se provoca con `X-Simular-Fallo`.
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
