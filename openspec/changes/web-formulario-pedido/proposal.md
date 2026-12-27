# Proposal

## Why

La API ya crea y edita pedidos, pero en la web un taller solo puede consultarlos. Este cambio trae el formulario y, con él, el punto 2 del núcleo: el mismo esquema en el formulario y en la API, con el mismo mensaje de error en el mismo lugar.

## What Changes

- **`/pedidos/nuevo` y `/pedidos/:id/editar`**, con un solo componente de formulario validado con el esquema de pedido compartido. La web no define reglas ni mensajes.
- **Errores 400 de la API** en el mismo campo y con el mismo formato que los del formulario. En los dos casos, el foco pasa al primer campo con error.
- **Total y adelanto en soles**, con el saldo calculado mientras se escribe.
- **Lo escrito no se pierde** si falla el servidor, no hay conexión o venció la sesión.
- **Un solo envío**, aunque se haga doble clic o se repita Enter.
- **Creación sin confirmar**: si no llega la respuesta de la API, un aviso pide buscar el pedido antes de guardar otra vez, para no duplicarlo.
- **Después de guardar**, la web va a la ficha con el foco en el título y un aviso. El listado no llega a mostrar datos anteriores.
- **Al editar**, estados de carga, error y pedido no encontrado.
- **Ficha mínima en `/pedidos/:id`** con los datos del pedido y enlaces para editar y para volver al listado con sus filtros.

La solicitud no lo dice, pero hace falta para cumplirla:

- **Función `centsToSoles` en `packages/schemas`**: hoy solo existe la conversión contraria, `solesToCents`.
- **Enlaces en el listado** a «Nuevo pedido» y a la ficha de cada pedido. Sin ellos solo se llegaría escribiendo la dirección, y «Volver» no tendría filtros que conservar.
- **«Cancelar» en el formulario**, para salir sin guardar.

Decidido por Desarrollador (taypedev) el 2026-12-26, al revisar este plan:

- **Sesión vencida al guardar**: por ahora solo un aviso, con un enlace para iniciar sesión en otra pestaña.
- **Conexión cortada al crear**: el aviso de arriba, solo en la web.
- **Edición**: siempre con datos recién consultados, porque el pedido pudo cambiar en otra pestaña.

Fuera de alcance: cambio de estado, eliminar, seguimiento, Playwright y cambios en la API. Quedan para más adelante, en cambios aparte, que la sesión se renueve con el uso y que la API reconozca un envío repetido (design.md, decisiones 7 y 8).

## Capabilities

### New Capabilities

- `formulario-de-pedido`: formulario de la web para crear y editar un pedido: validación, errores por campo, saldo calculado, envío y qué ocurre al guardar o al fallar.
- `ficha-del-pedido`: pantalla con los datos de un pedido y los enlaces para editarlo y volver al listado.

### Modified Capabilities

- `listado-de-pedidos`: agrega los enlaces a un pedido nuevo y a la ficha de cada pedido. No cambia ningún requisito existente.

## Impact

- **`packages/schemas`**: agrega `centsToSoles` y exporta la lista de medidas, que ya existe. No cambia ninguna regla ni mensaje.
- **`apps/web`**: páginas, formulario, consultas y estilos nuevos. El cliente HTTP conserva los errores por campo que hoy descarta, y la página protegida muestra el aviso después de guardar.
- **`apps/api` y base de datos**: sin cambios.
- **Dependencias**: ninguna nueva.
- **Documentación**: glosario de `CLAUDE.md`, con «ficha» y «aviso».
