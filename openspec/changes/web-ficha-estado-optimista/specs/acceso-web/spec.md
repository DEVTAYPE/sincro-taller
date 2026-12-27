# Spec Delta

## MODIFIED Requirements

### Requirement: Cambio de taller en otra pestaña
Al volver a una pestaña abierta, y antes de guardar un pedido, cambiar su estado o eliminarlo, la web SHALL comprobar de qué taller es la sesión. Si es de otro, MUST NOT modificar nada, MUST quitar de la pantalla y de la memoria los datos del anterior, y MUST avisar qué taller inició sesión y que lo no guardado se descartó. Si es del mismo, si solo venció o si no se pudo comprobar, lo escrito MUST conservarse.

#### Scenario: Regreso a la pestaña
- **WHEN** «Taller Rosa» deja abierto un formulario, «Sastrería Manuel» inicia sesión en otra pestaña y alguien vuelve a la primera
- **THEN** en lugar del formulario aparece un aviso con el nombre de «Sastrería Manuel» y un enlace a sus pedidos, y no queda a la vista ningún dato de «Taller Rosa»

#### Scenario: Guardar sin haber cambiado de pestaña
- **WHEN** las dos pestañas están a la vista en ventanas distintas y se guarda el formulario de la primera
- **THEN** aparece el mismo aviso, y la API no recibe ningún pedido

#### Scenario: Cambiar el estado o eliminar sin haber cambiado de pestaña
- **WHEN** las dos pestañas están a la vista en ventanas distintas y en la ficha de la primera se avanza el estado o se confirma la eliminación
- **THEN** aparece el mismo aviso, y la API no recibe el cambio ni la eliminación

#### Scenario: Vuelve el primer taller
- **WHEN** después de ese aviso por avanzar el estado o eliminar, «Taller Rosa» inicia sesión otra vez en la otra pestaña y se vuelve a la primera
- **THEN** aparece la ficha, y se puede avanzar el estado o eliminar el pedido sin recargar la página

#### Scenario: El mismo taller inicia sesión otra vez
- **WHEN** la sesión de «Taller Rosa» vence, vuelve a iniciarla en otra pestaña y regresa al formulario
- **THEN** lo escrito sigue ahí y se puede guardar

#### Scenario: No se pudo comprobar
- **WHEN** la comprobación falla al volver a la pestaña o al guardar
- **THEN** lo escrito se conserva y, si se estaba guardando, aparece el motivo como aviso y la API no recibe el pedido

#### Scenario: Cierre de sesión con un cambio en curso
- **WHEN** «Taller Rosa» avanza un estado, cierra sesión antes de la respuesta, el cambio falla y «Sastrería Manuel» inicia sesión en la misma pestaña
- **THEN** no se ve en ningún momento un pedido de «Taller Rosa»
