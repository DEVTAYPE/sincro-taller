# formulario-de-pedido Specification

## Purpose

Permite que un taller registre un pedido o corrija uno existente desde el navegador, con las mismas reglas y mensajes que la API y sin perder lo escrito cuando algo falla.

## Requirements

### Requirement: Creación de un pedido desde la web
`/pedidos/nuevo` SHALL pedir cliente, teléfono, prenda, fecha de entrega, medidas, total, adelanto y notas, y crear el pedido si los datos son válidos. Las medidas y las notas MUST poder quedar vacías.

#### Scenario: Pedido completo
- **WHEN** un taller llena todos los campos, con busto `88`, cintura `68.5`, total `350.5` y adelanto `100`, y envía el formulario
- **THEN** la API recibe esos datos, con las dos medidas como números y los importes como texto en soles, y la web muestra la ficha del pedido creado

#### Scenario: Sin medidas ni notas
- **WHEN** se envía el formulario con las medidas y las notas vacías y el resto válido
- **THEN** el pedido se crea sin ninguna medida y sin notas

### Requirement: Edición de un pedido desde la web
`/pedidos/:id/editar` SHALL mostrar el mismo formulario con los datos actuales del pedido, consultados al abrir la página, y los importes en soles con dos decimales. Guardar MUST conservar los datos que no se cambiaron.

#### Scenario: Datos del pedido en el formulario
- **WHEN** se abre la edición de un pedido con `totalCents` 35050, `depositCents` 5 y busto 88
- **THEN** los campos muestran `350.50`, `0.05` y `88`, y el resto de los datos del pedido

#### Scenario: Cambio de un solo dato
- **WHEN** se cambia solo la prenda y se guarda
- **THEN** la API recibe la prenda nueva y los demás datos sin cambios, incluidos los importes exactos

#### Scenario: Medida borrada
- **WHEN** se vacía el busto de un pedido que lo tenía y se guarda
- **THEN** la API recibe las medidas sin busto

#### Scenario: Pedido cambiado en otra pestaña
- **WHEN** la web tiene en memoria una versión anterior del pedido y se abre su edición
- **THEN** el formulario aparece con los datos nuevos, sin mostrar antes los anteriores

### Requirement: Carga, error y pedido inexistente al editar
Antes de tener el pedido, la página de edición SHALL mostrar un estado de carga. Si la consulta falla MUST mostrar un error con «Reintentar», y si el pedido no existe, «No encontramos el pedido» con un enlace al listado. En ninguno de los tres casos MUST aparecer el formulario.

#### Scenario: Consulta en curso
- **WHEN** se abre la edición y la respuesta aún no llega
- **THEN** aparece un mensaje de carga anunciado a las tecnologías de asistencia

#### Scenario: Fallo y reintento
- **WHEN** la consulta falla y luego se pulsa «Reintentar» con el servicio recuperado
- **THEN** aparece el formulario con los datos del pedido, y el foco queda en el título de la página

#### Scenario: Pedido inexistente o de otro taller
- **WHEN** la API responde 404
- **THEN** aparece «No encontramos el pedido» con un enlace al listado, sin «Reintentar»

### Requirement: Validación con el esquema compartido
Al enviar, el formulario SHALL validar con el esquema compartido y mostrar su mensaje junto a cada campo inválido, asociado a él para las tecnologías de asistencia y reconocible sin depender del color. Con datos inválidos MUST NOT llamar a la API. Un texto que no es un número en una medida MUST producir un error, y no descartarse.

#### Scenario: Formulario vacío
- **WHEN** se envía el formulario de creación sin llenar
- **THEN** aparecen, cada uno en su campo, «Ingresa el nombre del cliente», «Ingresa el teléfono del cliente», «Ingresa la prenda», «Ingresa la fecha de entrega», «Ingresa el total» e «Ingresa el adelanto. Si no hubo, escribe 0», y no se envía ninguna petición

#### Scenario: Medida inválida
- **WHEN** se escribe `301`, `abc`, `68,5` o `1e2` en el busto y se envía
- **THEN** aparece, solo en el busto, «Ingresa una medida entre 1 y 300 cm» en el primer caso e «Ingresa la medida en números y sin comas, como 68.5» en los demás

#### Scenario: Medida con solo espacios
- **WHEN** el busto contiene un espacio y se envía el formulario
- **THEN** el pedido se guarda sin esa medida, igual que si estuviera vacía

#### Scenario: Fecha incompleta o que no existe
- **WHEN** en la fecha se escribe solo el día y el mes, o `31/02/2026`
- **THEN** aparece «Ingresa una fecha que exista, con día, mes y año» en la fecha, y no el mensaje de una fecha vacía

#### Scenario: Año con una cifra de más
- **WHEN** en la fecha se escribe el año `20266`
- **THEN** aparece «El año debe estar entre 2000 y 2099» en la fecha

#### Scenario: Total copiado de la ficha
- **WHEN** el total es `12,000.00`, como lo muestra la ficha
- **THEN** aparece «Ingresa el total sin comas y con máximo 2 decimales, como 1200.50» en el total

#### Scenario: Adelanto mayor que el total
- **WHEN** el total es `100`, el adelanto es `200` y falta el cliente
- **THEN** aparecen «El adelanto no puede superar el total» en el adelanto e «Ingresa el nombre del cliente» en el cliente, en el mismo envío

#### Scenario: Datos corregidos
- **WHEN** se corrigen los campos y se envía otra vez
- **THEN** los mensajes anteriores desaparecen y la petición se envía

### Requirement: Errores 400 de la API en su campo
Los errores por campo de una respuesta 400 SHALL mostrarse en el mismo campo, con el mismo formato y la misma asociación que los del formulario. Lo escrito MUST conservarse. Si ningún error corresponde a un campo visible, el mensaje general MUST mostrarse como aviso.

#### Scenario: Teléfono rechazado por la API
- **WHEN** el formulario acepta los datos y la API responde 400 con «Ingresa un teléfono de 6 a 15 dígitos, separados solo por un espacio o un guion» en `customerPhone`
- **THEN** el mensaje aparece en el teléfono igual que si lo hubiera detectado el formulario, sin aviso general, y todo lo escrito se conserva

#### Scenario: Medida rechazada por la API
- **WHEN** la API responde 400 con un error en `measurements.bust`
- **THEN** el mensaje aparece en el busto

#### Scenario: Error sin campo visible
- **WHEN** la API responde 400 con `errors` vacío o con un campo que el formulario no tiene
- **THEN** aparece el mensaje general de la respuesta como aviso

### Requirement: Foco en el primer campo con error
Cuando un envío termina con errores en los campos, el foco SHALL pasar al primero de ellos en el orden de la pantalla, tanto si los detecta el formulario como si los devuelve la API. En cada envío, el error de ese campo MUST anunciarse una sola vez, y los demás, recién cuando el foco llegue a ellos.

#### Scenario: Error detectado por el formulario
- **WHEN** se envía el formulario con la prenda y el total inválidos
- **THEN** el foco queda en la prenda

#### Scenario: Error devuelto por la API
- **WHEN** la API responde 400 con errores en `deposit` y en `customerPhone`
- **THEN** el foco queda en el teléfono

#### Scenario: Error en el campo que ya tiene el foco
- **WHEN** se pulsa Enter en el teléfono, y la API lo rechaza dos veces con el mismo mensaje
- **THEN** el mensaje se anuncia las dos veces, aunque el foco no se mueva

### Requirement: Saldo calculado al escribir
El formulario SHALL mostrar el saldo en soles, total menos adelanto, y actualizarlo mientras se escribe. Si un importe falta o es inválido, o el adelanto supera el total, MUST NOT mostrar ningún importe.

#### Scenario: Importes válidos
- **WHEN** se escribe `350` en el total y `100` en el adelanto
- **THEN** el saldo es «S/ 250.00», y al cambiar el adelanto a `100.50` pasa a «S/ 249.50»

#### Scenario: Importe incompleto o inválido
- **WHEN** falta el adelanto, el total es `12.345` o el adelanto es mayor que el total
- **THEN** no se muestra ningún importe de saldo, y se indica que depende del total y del adelanto

#### Scenario: Edición recién abierta
- **WHEN** se abre la edición de un pedido
- **THEN** se ve su saldo actual sin tener que escribir nada

### Requirement: Fallo al guardar sin perder datos
Si guardar falla por el servidor o por la conexión, el formulario SHALL mostrar un aviso en español, anunciado y sin detalles técnicos. Todo lo escrito MUST conservarse, y MUST poder enviarse otra vez.

#### Scenario: Error del servidor
- **WHEN** la API responde 500 y luego se envía otra vez con el servicio recuperado
- **THEN** el aviso aparece con todos los campos como estaban, y el segundo envío guarda el pedido sin volver a escribir nada

#### Scenario: Sin conexión al editar
- **WHEN** se guarda una edición sin conexión
- **THEN** aparece «No pudimos conectar con el servicio. Inténtalo de nuevo más tarde», y lo escrito se conserva

#### Scenario: Pedido eliminado mientras se editaba
- **WHEN** la API responde 404 al guardar una edición
- **THEN** aparece «No encontramos el pedido» como aviso, y lo escrito se conserva

### Requirement: Creación sin confirmar
Si al crear un pedido no llega una respuesta de la API que se pueda leer, el formulario SHALL avisar que no se sabe si el pedido se creó y ofrecer un enlace que lo busca por cliente en otra pestaña. Si el pedido no llegó a enviarse, MUST mostrar el motivo sin pedir que se busque. Lo escrito MUST conservarse, y MUST poder enviarse otra vez.

#### Scenario: Conexión cortada al crear
- **WHEN** se envía un pedido nuevo de «Lucía Fernández» y la conexión se corta antes de recibir la respuesta
- **THEN** aparece «No pudimos confirmar si el pedido se creó. Búscalo en tus pedidos antes de guardar otra vez», con un enlace que abre en otra pestaña el listado filtrado por «Lucía Fernández», y lo escrito se conserva

#### Scenario: Respuesta incompleta o ajena a la API
- **WHEN** al crear llega una respuesta a medias, o un error de un intermediario que no tiene el formato de la API
- **THEN** aparece el mismo aviso, con el mismo enlace

#### Scenario: Fallo informado por la API
- **WHEN** la API responde 500 al crear
- **THEN** aparece el mensaje de la API, sin el enlace para buscar el pedido

#### Scenario: Sin conexión desde antes de crear
- **WHEN** se envía un pedido nuevo cuando ya no hay conexión
- **THEN** aparece «No pudimos conectar con el servicio. Inténtalo de nuevo más tarde», sin el enlace para buscar el pedido, y lo escrito se conserva

### Requirement: Sesión vencida al guardar
Si la sesión venció, guardar SHALL mostrar un aviso con un enlace que abre el inicio de sesión en otra pestaña. La web MUST NOT salir del formulario ni borrar lo escrito.

#### Scenario: Volver a guardar después de iniciar sesión
- **WHEN** la API responde 401 al guardar, el taller inicia sesión en otra pestaña y vuelve a enviar el formulario
- **THEN** el pedido se guarda con lo que ya estaba escrito

### Requirement: Un solo envío a la vez
Desde que se envía y hasta que falla o aparece la ficha, el formulario SHALL ignorar cualquier otro envío, aunque ocurra en el mismo instante. Mientras espera la respuesta MUST indicar que está guardando, y el botón MUST conservar el foco.

#### Scenario: Envío repetido
- **WHEN** se hace doble clic en el botón, o se repite Enter, antes de que aparezca la ficha
- **THEN** la API recibe una sola petición, y se anuncia «Guardando…»

#### Scenario: Envío después de un fallo
- **WHEN** el primer envío falla y se envía otra vez
- **THEN** la API recibe la segunda petición

### Requirement: Ficha después de guardar
Al guardar, la web SHALL mostrar la ficha en `/pedidos/:id` con los datos nuevos, el foco en su título y un aviso anunciado: «Pedido creado» o «Cambios guardados». El aviso MUST NOT repetirse al recargar ni al volver con el historial, y «Atrás» MUST NOT llevar al formulario ya enviado.

#### Scenario: Pedido creado
- **WHEN** se crea un pedido desde `/pedidos`
- **THEN** se ve su ficha con «Pedido creado» y el foco en el título, y «Atrás» lleva al listado

#### Scenario: Cambios guardados
- **WHEN** se guarda una edición
- **THEN** la ficha muestra «Cambios guardados» y los datos nuevos, sin mostrar antes los anteriores

#### Scenario: Página recargada
- **WHEN** se recarga la ficha después de guardar
- **THEN** los datos siguen ahí y el aviso no

#### Scenario: Listado después de guardar
- **WHEN** se vuelve al listado después de crear o editar
- **THEN** el listado muestra los datos nuevos, y en ningún momento los anteriores

### Requirement: Salida sin guardar
El formulario SHALL ofrecer un enlace «Cancelar» que no guarda nada. Al crear MUST llevar al listado con los filtros que tenía, y al editar, a la ficha del pedido.

#### Scenario: Cancelar una creación
- **WHEN** se abre el formulario desde `/pedidos?status=READY&page=2` y se elige «Cancelar»
- **THEN** la web muestra `/pedidos?status=READY&page=2`, y la API no recibe ningún pedido

#### Scenario: Cancelar una edición
- **WHEN** se cambia un dato en la edición y se elige «Cancelar»
- **THEN** la web muestra la ficha con los datos sin cambiar

### Requirement: Formulario con teclado, lector de pantalla y celular
El formulario SHALL poder completarse y enviarse solo con el teclado, en el orden de la pantalla y con foco visible. Cada campo MUST tener etiqueta, las medidas MUST estar agrupadas bajo un nombre común, y los campos opcionales MUST indicarse. MUST NOT haber desplazamiento horizontal en una pantalla de 320 píxeles.

#### Scenario: Creación solo con teclado
- **WHEN** se recorre el formulario con Tab, se llenan los campos y se pulsa Enter en el adelanto
- **THEN** el foco pasa por todos los campos en el orden de la pantalla, y el pedido se crea

#### Scenario: Salto de línea en las notas
- **WHEN** se pulsa Enter dentro de las notas
- **THEN** se agrega una línea y el formulario no se envía
