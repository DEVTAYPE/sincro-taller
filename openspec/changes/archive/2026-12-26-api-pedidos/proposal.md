# Proposal

## Why

La API sabe qué taller la usa y la base ya guarda pedidos, pero no hay ninguna ruta para consultarlos ni cambiarlos. Las pantallas dependen de ellas, y tres puntos del núcleo empiezan aquí: el mismo esquema en formulario y API, el cambio de estado que puede fallar y los filtros en la URL.

## What Changes

- **Esquema del pedido en `packages/schemas`**, para el formulario y la API, con mensajes en español. Total y adelanto se reciben en soles, con máximo 2 decimales, y el servidor los convierte a céntimos sin errores de redondeo. El adelanto no puede superar el total.
- **`dueDate` viaja como `YYYY-MM-DD`** y no cambia de día por la zona horaria.
- **`GET /api/orders`**: filtros `status`, `q` (nombre del cliente, sin distinguir mayúsculas) y `page`. Son 10 por página, ordenados por fecha de entrega e id. Devuelve `orders`, `total`, `page` y `totalPages`. Un parámetro inválido vuelve a su valor predeterminado, definido en un esquema compartido.
- **`POST /api/orders`** y **`GET`, `PUT` y `DELETE /api/orders/:id`**. `PUT` no cambia el estado.
- **`PATCH /api/orders/:id/status`**: solo avanza al estado siguiente; si no corresponde, 409. De dos peticiones simultáneas, solo una avanza.
- **Aislamiento**: un pedido de otro taller responde 404, igual que uno inexistente.
- **`GET /api/tracking/:token`**, pública: solo `garment`, `status`, `dueDate` y `balanceCents`. Con un token inexistente, 404.
- **Fallo simulado**: con `X-Simulate-Failure: 1`, el `PATCH` responde 500 sin modificar datos. Solo funciona si `ALLOW_SIMULATED_FAILURE=true`.
- **Pruebas** escritas antes del código: Supertest para las rutas y Vitest para los esquemas.

Los nombres de la solicitud que estaban en español siguen las reglas de `CLAUDE.md`: `/api/pedidos` es `/api/orders`, `pagina` es `page`, `X-Simular-Fallo` es `X-Simulate-Failure` y `PERMITIR_FALLO_SIMULADO` es `ALLOW_SIMULATED_FAILURE`.

Fuera de alcance: pantallas, cambios en la base de datos, búsqueda sin tildes y retroceder o saltar estados.

## Capabilities

### New Capabilities

- `pedidos`: datos de un pedido y sus reglas de validación; creación, consulta, edición, eliminación y listado con filtros, siempre dentro del taller que inició sesión.
- `estado-del-pedido`: avance de un pedido al estado siguiente, también ante peticiones simultáneas, y fallo simulado para demostrar la reversión en la web.
- `seguimiento`: consulta pública de un pedido con su enlace, limitada a lo que puede ver el cliente.

### Modified Capabilities

Ninguna. Las rutas nuevas usan la sesión y el formato de error que ya describen `autenticacion` y `errores-de-la-api`.

## Impact

- **Código**: `packages/schemas` (esquemas del pedido) y `apps/api` (dominio, servicio, repositorio, rutas, configuración y ayudas de prueba). `apps/web` no cambia.
- **Datos**: sin migraciones. El modelo `Order` ya tiene todas las columnas.
- **Dependencia por aprobar**: `vitest` como dependencia de desarrollo de `packages/schemas`, en la misma versión que ya usa la API. No se descarga ningún paquete nuevo. Permite probar los esquemas sin base de datos.
- **Entorno**: variable opcional `ALLOW_SIMULATED_FAILURE`, `false` por defecto. Para probar el fallo, Desarrollador (taypedev) la agrega a `apps/api/.env`.
- **Documentación**: `apps/api/.env.example`, el glosario de `CLAUDE.md` (`total` y `deposit`, en soles) y el diagrama de arquitectura, al que le faltan `DELETE /api/orders/:id` y el código 409.
