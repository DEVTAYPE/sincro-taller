# seguimiento Specification

## Purpose

Permite que el cliente final consulte cómo va su pedido con el enlace que le da el taller, sin iniciar sesión y sin ver datos que no le corresponden.

## Requirements

### Requirement: Consulta pública de un pedido
`GET /api/tracking/:token` SHALL responder 200, sin exigir sesión, con exactamente `garment`, `status`, `dueDate` y `balanceCents`. MUST NOT incluir medidas, teléfono, notas, nombre del cliente, importes por separado ni identificadores.

#### Scenario: Enlace válido sin sesión
- **WHEN** un cliente sin sesión consulta el token de un pedido con medidas, teléfono y notas
- **THEN** responde 200 con exactamente esos cuatro campos y no entrega una cookie de sesión

#### Scenario: Pedido actualizado
- **WHEN** el taller avanza el estado del pedido y el cliente vuelve a consultar su enlace
- **THEN** recibe el estado nuevo

### Requirement: Enlace inválido
Un token que no corresponde a ningún pedido SHALL responder 404 con «Este enlace no es válido».

#### Scenario: Token inexistente
- **WHEN** se consulta un token con el formato correcto que no existe, un texto cualquiera o el `id` de un pedido
- **THEN** responde 404 con ese mensaje

#### Scenario: Pedido eliminado
- **WHEN** el taller elimina un pedido y se consulta su enlace
- **THEN** responde 404 con ese mensaje

### Requirement: Seguimiento de solo lectura
La ruta de seguimiento MUST NOT permitir cambios en el pedido.

#### Scenario: Intento de modificación
- **WHEN** se envía `POST`, `PUT`, `PATCH` o `DELETE` a `/api/tracking/:token` con un token válido
- **THEN** responde 404 y el pedido no cambia
