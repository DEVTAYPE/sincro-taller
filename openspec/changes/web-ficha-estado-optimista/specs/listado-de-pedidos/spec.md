# Spec Delta

## ADDED Requirements

### Requirement: Listado al día después de un cambio en la ficha
Al volver de la ficha, el listado SHALL reflejar el cambio de estado o la eliminación desde el primer momento, y consultar otra vez los pedidos. Un pedido que cambió de estado MUST NOT aparecer en un listado filtrado por el anterior. Si el cambio falló, el listado MUST mostrar el estado que tenía.

#### Scenario: Volver al listado sin filtro de estado
- **WHEN** se abre un pedido desde `/pedidos`, avanza a `CUTTING` y se vuelve
- **THEN** el pedido aparece con «En corte», sin verse antes «Pendiente» ni un mensaje de carga

#### Scenario: Volver al listado filtrado por el estado anterior
- **WHEN** se abre un pedido desde `/pedidos?status=PENDING`, avanza a `CUTTING` y se vuelve
- **THEN** el pedido no aparece en ningún momento, y el total no lo cuenta

#### Scenario: Volver después de un fallo
- **WHEN** el cambio de estado falla y se vuelve al listado
- **THEN** el pedido aparece con el estado anterior

#### Scenario: Volver antes de la respuesta
- **WHEN** se vuelve al listado con el cambio en curso, y la API responde después
- **THEN** el listado termina mostrando el estado que tiene la API, sin recargar la página

#### Scenario: Pedido eliminado
- **WHEN** se elimina un pedido y la web muestra el listado
- **THEN** el pedido no aparece en ningún momento
