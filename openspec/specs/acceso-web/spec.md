# acceso-web Specification

## Purpose

Permite que un taller entre a la aplicación desde el navegador, vuelva a donde estaba si su sesión vence y salga sin dejar sus datos a la vista de quien use el equipo después.

## Requirements

### Requirement: Formulario de inicio de sesión
`/login` SHALL pedir correo y contraseña, y con credenciales correctas llevar al taller a sus pedidos. El formulario MUST poder completarse y enviarse solo con el teclado.

#### Scenario: Ingreso correcto
- **WHEN** un taller escribe su correo y su contraseña correctos y envía el formulario
- **THEN** la web muestra `/pedidos` con el nombre del taller

#### Scenario: Solo con teclado
- **WHEN** se recorre el formulario con Tab y se pulsa Enter en la contraseña
- **THEN** el foco pasa por correo, contraseña y botón, siempre visible, y Enter envía el formulario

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

### Requirement: Aviso general del inicio de sesión
Un fallo que no corresponde a un campo SHALL mostrarse como un aviso general en español, anunciado a las tecnologías de asistencia. Los datos escritos MUST conservarse.

#### Scenario: Credenciales incorrectas
- **WHEN** la API responde 401 al inicio de sesión
- **THEN** aparece «Correo o contraseña incorrectos», sin señalar cuál de los dos falló, y el correo sigue escrito

#### Scenario: Servicio sin conexión
- **WHEN** se envía el formulario y la API no está disponible
- **THEN** aparece un aviso comprensible y sin detalles técnicos, y se puede volver a enviar

#### Scenario: Envío repetido
- **WHEN** se envía el formulario otra vez mientras la primera petición sigue en curso
- **THEN** la API recibe una sola petición

### Requirement: Páginas protegidas
Las páginas del taller SHALL mostrarse solo después de confirmar la sesión con la API. Mientras tanto MUST mostrarse un estado de carga. Un fallo al comprobarla MUST NOT tratarse como falta de sesión.

#### Scenario: Sin sesión
- **WHEN** alguien sin sesión abre `/pedidos`
- **THEN** ve `/login`, sin que aparezca antes la pantalla de pedidos

#### Scenario: Fallo al comprobar la sesión
- **WHEN** la comprobación falla por un error 500 o de red
- **THEN** aparece un error con «Reintentar», y al reintentar con éxito se muestra la página pedida

#### Scenario: Raíz del sitio
- **WHEN** un taller con sesión abre `/`
- **THEN** ve `/pedidos`

### Requirement: Regreso a la ruta anterior
Después de iniciar sesión, la web SHALL volver a la ruta interna que se intentó abrir, con sus parámetros, o a `/pedidos` si no hubo ninguna. El destino MUST NOT poder fijarse desde un enlace.

#### Scenario: Enlace con filtros sin sesión
- **WHEN** alguien sin sesión abre `/pedidos?status=READY&page=2` e inicia sesión
- **THEN** ve esa misma dirección, y «Atrás» no lo devuelve a `/login`

#### Scenario: Sesión vencida durante el uso
- **WHEN** la sesión vence y el taller cambia de filtro, por lo que la API responde 401
- **THEN** ve `/login` y, al iniciar sesión, el listado con el filtro que había elegido

#### Scenario: Destino externo en el enlace
- **WHEN** alguien abre `/login` con la dirección de otro sitio en sus parámetros e inicia sesión
- **THEN** ve `/pedidos`

#### Scenario: Inicio de sesión con sesión abierta
- **WHEN** un taller con sesión abre `/login`
- **THEN** ve `/pedidos` sin tener que iniciar sesión otra vez

### Requirement: Cierre de sesión en la web
Toda página protegida SHALL ofrecer un botón para cerrar sesión que la elimina en la API, borra los datos guardados en la web y lleva a `/login`.

#### Scenario: Cierre correcto
- **WHEN** un taller cierra sesión mientras ve pedidos filtrados
- **THEN** ve `/login`, y el siguiente inicio de sesión abre `/pedidos` sin esos filtros

#### Scenario: Otro taller en el mismo navegador
- **WHEN** un taller cierra sesión, o su sesión vence, y otro inicia sesión
- **THEN** el segundo no ve en ningún momento pedidos del primero

#### Scenario: Fallo al cerrar sesión
- **WHEN** la API no responde al cierre
- **THEN** aparece un aviso que permite intentarlo otra vez, y la web no aparenta que la sesión se cerró

### Requirement: Foco al cambiar de página
Al abrirse una página, el foco SHALL pasar a su título, para que quien usa teclado o lector de pantalla sepa dónde está. Cambiar los filtros de una misma página MUST NOT mover el foco a ese título.

#### Scenario: Después de iniciar sesión
- **WHEN** el inicio de sesión es correcto
- **THEN** el foco queda en el título de la página de pedidos

### Requirement: Direcciones inexistentes y fallos inesperados
Una dirección que no existe o un fallo al mostrar una página SHALL producir un mensaje en español con un enlace a los pedidos, sin detalles técnicos.

#### Scenario: Dirección inexistente
- **WHEN** se abre `/no-existe`
- **THEN** aparece «No encontramos esta página» con un enlace a `/pedidos`

### Requirement: Título de la pestaña
Cada página SHALL mostrar en la pestaña del navegador su nombre seguido del de la aplicación, también mientras espera un pedido y cuando muestra un error. El título MUST NOT incluir datos de un cliente, porque queda en el historial del navegador.

#### Scenario: Cambio de página
- **WHEN** un taller pasa del listado a la ficha de un pedido de «Lucía Fernández»
- **THEN** la pestaña pasa de «Pedidos | Sincro Taller» a «Ficha del pedido | Sincro Taller», sin mostrar en ningún momento el nombre del cliente

#### Scenario: Página que no se pudo mostrar
- **WHEN** se abre una dirección que no existe, o la ficha de un pedido que no existe
- **THEN** la pestaña dice «No encontramos esta página | Sincro Taller» o «No encontramos el pedido | Sincro Taller», respectivamente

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
