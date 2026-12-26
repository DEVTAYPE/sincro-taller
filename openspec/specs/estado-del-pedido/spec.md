# estado-del-pedido Specification

## Purpose

Lleva cada pedido por su ciclo de vida, un paso a la vez, sin que dos personas del mismo taller lo hagan saltar un estado, y permite provocar un fallo para demostrar cómo reacciona la web.

## Requirements

### Requirement: Avance al estado siguiente
`PATCH /api/orders/:id/status` SHALL recibir en `status` el estado de destino, guardarlo si es el siguiente al actual y responder 200 con el pedido actualizado. El orden MUST ser `PENDING`, `CUTTING`, `FITTING`, `READY`, `DELIVERED`.

#### Scenario: Recorrido completo
- **WHEN** un pedido en `PENDING` recibe, uno tras otro, `CUTTING`, `FITTING`, `READY` y `DELIVERED`
- **THEN** cada petición responde 200 con el estado enviado, y los demás datos del pedido no cambian

### Requirement: Cambio de estado no permitido
Un destino que no es el siguiente al estado actual SHALL responder 409 con «El pedido no puede pasar a ese estado», sin modificar el pedido.

#### Scenario: Saltar, retroceder o repetir
- **WHEN** un pedido en `CUTTING` recibe `READY`, `PENDING` o `CUTTING`
- **THEN** responde 409 y el pedido sigue en `CUTTING`

#### Scenario: Pedido entregado
- **WHEN** un pedido en `DELIVERED` recibe cualquier estado
- **THEN** responde 409 y el pedido sigue en `DELIVERED`

### Requirement: Estado de destino válido
Un `status` ausente o que no es uno de los cinco estados SHALL responder 400 con «Elige un estado válido» en `status`.

#### Scenario: Estado desconocido o ausente
- **WHEN** se envía `status` con `LISTO`, o un cuerpo sin `status`
- **THEN** responde 400 con ese mensaje, y el pedido no cambia

### Requirement: Cambios simultáneos
Si dos peticiones simultáneas piden el mismo avance, exactamente una SHALL responder 200 y la otra 409. El pedido MUST avanzar un solo estado.

#### Scenario: Dos peticiones a la vez
- **WHEN** dos peticiones para pasar un pedido de `PENDING` a `CUTTING` coinciden antes de que alguna termine
- **THEN** una responde 200, la otra 409, y el pedido queda en `CUTTING`

### Requirement: Fallo simulado del cambio de estado
Con el fallo simulado permitido, un cambio de estado válido con el encabezado `X-Simulate-Failure: 1` SHALL responder 500 con el mismo cuerpo que un error interno real, sin modificar el pedido. Solo MUST afectar a esta ruta y a ese valor.

#### Scenario: Fallo provocado
- **WHEN** se envía un avance válido con `X-Simulate-Failure: 1` y el fallo está permitido
- **THEN** responde 500 con el mensaje genérico, y ningún dato del pedido cambia, tampoco su fecha de actualización

#### Scenario: Reintento sin el encabezado
- **WHEN** se repite la misma petición sin el encabezado
- **THEN** responde 200 y el pedido avanza

#### Scenario: Otra ruta u otro valor
- **WHEN** se envía `X-Simulate-Failure: 1` en una edición, o `X-Simulate-Failure: 0` en un cambio de estado
- **THEN** la petición se procesa con normalidad

### Requirement: Fallo simulado desactivado por defecto
El fallo simulado SHALL funcionar solo si `ALLOW_SIMULATED_FAILURE` es `true`. Sin la variable o con `false`, el encabezado MUST ignorarse. Con otro valor, la API MUST NOT arrancar.

#### Scenario: Encabezado sin permiso
- **WHEN** se envía un avance válido con `X-Simulate-Failure: 1` y el fallo no está permitido
- **THEN** responde 200 y el pedido avanza

#### Scenario: Valor desconocido en la configuración
- **WHEN** `ALLOW_SIMULATED_FAILURE` es `TRUE` o `1`
- **THEN** la API no arranca y el mensaje nombra la variable
