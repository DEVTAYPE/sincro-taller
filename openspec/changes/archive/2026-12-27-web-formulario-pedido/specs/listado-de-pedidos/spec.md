# Spec Delta

## ADDED Requirements

### Requirement: Accesos desde el listado
El listado SHALL ofrecer un enlace para registrar un pedido nuevo, también cuando no hay pedidos, y en cada pedido un enlace a su ficha con el nombre del cliente.

#### Scenario: Pedido nuevo
- **WHEN** un taller sin pedidos abre `/pedidos` y elige «Nuevo pedido»
- **THEN** la web muestra `/pedidos/nuevo`

#### Scenario: Ficha de un pedido
- **WHEN** se elige el cliente de un pedido del listado
- **THEN** la web muestra la ficha de ese pedido
