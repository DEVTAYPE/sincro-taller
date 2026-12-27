# Spec Delta

## ADDED Requirements

### Requirement: Título de la pestaña
Cada página SHALL mostrar en la pestaña del navegador su nombre seguido del de la aplicación, también mientras espera un pedido y cuando muestra un error. El título MUST NOT incluir datos de un cliente, porque queda en el historial del navegador.

#### Scenario: Cambio de página
- **WHEN** un taller pasa del listado a la ficha de un pedido de «Lucía Fernández»
- **THEN** la pestaña pasa de «Pedidos | Sincro Taller» a «Ficha del pedido | Sincro Taller», sin mostrar en ningún momento el nombre del cliente

#### Scenario: Página que no se pudo mostrar
- **WHEN** se abre una dirección que no existe, o la ficha de un pedido que no existe
- **THEN** la pestaña dice «No encontramos esta página | Sincro Taller» o «No encontramos el pedido | Sincro Taller», respectivamente

### Requirement: Cambio de taller en otra pestaña
Al volver a una pestaña abierta, y antes de guardar un pedido, la web SHALL comprobar de qué taller es la sesión. Si es de otro, MUST NOT guardar nada, MUST quitar de la pantalla y de la memoria los datos del anterior, y MUST avisar qué taller inició sesión y que lo no guardado se descartó. Si es del mismo, si solo venció o si no se pudo comprobar, lo escrito MUST conservarse.

#### Scenario: Regreso a la pestaña
- **WHEN** «Taller Rosa» deja abierto un formulario, «Sastrería Manuel» inicia sesión en otra pestaña y alguien vuelve a la primera
- **THEN** en lugar del formulario aparece un aviso con el nombre de «Sastrería Manuel» y un enlace a sus pedidos, y no queda a la vista ningún dato de «Taller Rosa»

#### Scenario: Guardar sin haber cambiado de pestaña
- **WHEN** las dos pestañas están a la vista en ventanas distintas y se guarda el formulario de la primera
- **THEN** aparece el mismo aviso, y la API no recibe ningún pedido

#### Scenario: El mismo taller inicia sesión otra vez
- **WHEN** la sesión de «Taller Rosa» vence, vuelve a iniciarla en otra pestaña y regresa al formulario
- **THEN** lo escrito sigue ahí y se puede guardar

#### Scenario: No se pudo comprobar
- **WHEN** la comprobación falla al volver a la pestaña o al guardar
- **THEN** lo escrito se conserva y, si se estaba guardando, aparece el motivo como aviso y la API no recibe el pedido

## MODIFIED Requirements

### Requirement: Errores junto a cada campo
La web SHALL validar con el esquema compartido antes de enviar y mostrar cada mensaje junto a su campo, asociado a él para las tecnologías de asistencia y reconocible sin depender del color. Con datos inválidos MUST NOT llamar a la API, y el foco MUST pasar al primer campo inválido. En cada envío, el error de ese campo MUST anunciarse una sola vez, y los demás, recién cuando el foco llegue a ellos.

#### Scenario: Campos vacíos
- **WHEN** se envía el formulario vacío
- **THEN** aparecen «Ingresa tu correo» e «Ingresa tu contraseña» en sus campos, el foco queda en el correo y no se envía ninguna petición

#### Scenario: Correo con formato inválido
- **WHEN** se envía `taller@` con una contraseña
- **THEN** aparece «Ingresa un correo válido, como nombre@ejemplo.com» en el correo y ningún mensaje en la contraseña

#### Scenario: Error en el campo que ya tiene el foco
- **WHEN** se pulsa Enter dos veces en la contraseña vacía
- **THEN** «Ingresa tu contraseña» se anuncia las dos veces, aunque el foco no se mueva

#### Scenario: Datos corregidos
- **WHEN** se corrigen los campos y se envía otra vez
- **THEN** los mensajes anteriores desaparecen y la petición se envía
