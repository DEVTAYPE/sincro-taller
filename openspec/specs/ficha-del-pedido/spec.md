# ficha-del-pedido Specification

## Purpose

Permite que un taller consulte todos los datos de un pedido en una sola pantalla y, desde ella, avance su estado, lo edite, copie su enlace de seguimiento, lo elimine o vuelva al listado que estaba viendo.

## Requirements

### Requirement: Datos del pedido en la ficha
`/pedidos/:id` SHALL mostrar cliente, teléfono, prenda, estado en español, fecha de entrega, medidas en centímetros, total, adelanto y saldo en soles, y notas. Solo MUST mostrar las medidas registradas, y MUST indicar cuando no hay medidas o notas.

#### Scenario: Pedido con todos sus datos
- **WHEN** se abre la ficha de un pedido en `CUTTING`, con busto 88, cintura 68.5, `dueDate` `2026-12-25`, total 35000, adelanto 10000 y saldo 25000
- **THEN** se ven sus datos de cliente y prenda, «En corte», «25 dic. 2026», «Busto» con «88 cm», «Cintura» con «68.5 cm», «S/ 350.00», «S/ 100.00», «S/ 250.00» y sus notas

#### Scenario: Pedido sin medidas ni notas
- **WHEN** el pedido no tiene medidas ni notas
- **THEN** aparecen «Sin medidas registradas» y «Sin notas»

### Requirement: Carga, error y pedido inexistente en la ficha
Sin datos que mostrar, la ficha SHALL indicar que está cargando, que la consulta falló, con «Reintentar», o que el pedido no existe, con un enlace al listado. Los tres MUST anunciarse a las tecnologías de asistencia. Un pedido de otro taller MUST verse igual que uno inexistente.

#### Scenario: Consulta en curso
- **WHEN** se abre la ficha y la respuesta aún no llega
- **THEN** aparece un mensaje de carga

#### Scenario: Fallo y reintento
- **WHEN** la consulta falla y luego se pulsa «Reintentar» con el servicio recuperado
- **THEN** aparecen los datos del pedido, y el foco queda en el título

#### Scenario: Pedido inexistente, de otro taller o con identificador inválido
- **WHEN** la API responde 404
- **THEN** aparece «No encontramos el pedido» con un enlace al listado, sin «Reintentar»

#### Scenario: Fallo al actualizar una ficha visible
- **WHEN** la ficha ya muestra el pedido y falla su actualización al volver a la pestaña
- **THEN** los datos siguen visibles

### Requirement: Enlaces para editar y volver
La ficha SHALL ofrecer un enlace para editar el pedido y otro para volver al listado. Volver MUST conservar el estado, la búsqueda y la página que tenía el listado, también después de editar. Si no se llegó desde el listado, MUST llevar a `/pedidos`.

#### Scenario: Volver con filtros
- **WHEN** se abre un pedido desde `/pedidos?status=READY&q=sal&page=2` y se elige volver
- **THEN** la web muestra `/pedidos?status=READY&q=sal&page=2`

#### Scenario: Volver después de editar
- **WHEN** se abre un pedido desde un listado con filtros, se edita, se guarda y se elige volver
- **THEN** la web muestra el listado con esos mismos filtros

#### Scenario: Ficha abierta desde un enlace directo
- **WHEN** se abre `/pedidos/:id` escribiendo la dirección y se elige volver
- **THEN** la web muestra `/pedidos`

### Requirement: Ficha con teclado, lector de pantalla y celular
El título de la ficha SHALL identificar al cliente y recibir el foco cuando el pedido aparece. Sus enlaces MUST poder usarse con el teclado, con foco visible. MUST NOT haber desplazamiento horizontal en una pantalla de 320 píxeles, tampoco con un nombre de 100 caracteres sin espacios.

#### Scenario: Ficha abierta desde el listado
- **WHEN** se activa con Enter el enlace de un pedido de «Salud Paredes»
- **THEN** el foco queda en el título «Pedido de Salud Paredes»
