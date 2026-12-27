# listado-de-pedidos Specification

## Purpose

Permite que un taller encuentre un pedido desde el navegador, por estado o por cliente, con una dirección que puede recargar, compartir y recorrer con «Atrás» sin perder lo que estaba viendo.

## Requirements

### Requirement: Datos visibles de cada pedido
El listado SHALL mostrar de cada pedido el cliente, la prenda, el estado en español, la fecha de entrega y el saldo en soles. La fecha MUST ser la guardada, sin importar la zona horaria del navegador, y el estado MUST distinguirse sin depender del color.

#### Scenario: Pedido en corte con saldo
- **WHEN** la API devuelve un pedido en `CUTTING`, con `dueDate` `2026-12-25` y `balanceCents` 25000
- **THEN** se ven su cliente, su prenda, «En corte», «25 dic. 2026» y «S/ 250.00»

#### Scenario: Navegador en otra zona horaria
- **WHEN** el navegador está en Lima (UTC−5) o en Kiritimati (UTC+14)
- **THEN** la fecha visible sigue siendo «25 dic. 2026»

### Requirement: Filtros guardados en la URL
`/pedidos` SHALL tomar sus filtros solo de los parámetros `status`, `q` y `page` de la URL, los mismos de la API. Un parámetro ausente o inválido MUST tomar su valor predeterminado sin afectar a los demás.

#### Scenario: Enlace compartido o página recargada
- **WHEN** se abre o se recarga `/pedidos?status=READY&q=sal&page=2`
- **THEN** se ven la página 2 de los pedidos listos cuyo cliente contiene «sal», el filtro «Listo» marcado y «sal» en el campo de búsqueda

#### Scenario: Sin parámetros
- **WHEN** se abre `/pedidos`
- **THEN** se ve la primera página de los pedidos de todos los estados, con el campo de búsqueda vacío

#### Scenario: Parámetros inválidos
- **WHEN** se abre `/pedidos?status=OTRO&q=sal&page=abc`
- **THEN** se ve la primera página de los pedidos de todos los estados cuyo cliente contiene «sal»

### Requirement: Filtro por estado
El taller SHALL poder elegir un estado o todos. La elección MUST crear una entrada en el historial, volver a la página 1 y conservar la búsqueda, y la opción activa MUST indicarse también a las tecnologías de asistencia.

#### Scenario: Cambio de estado
- **WHEN** en `/pedidos?q=sal&page=3` se elige «Listo»
- **THEN** la dirección pasa a `/pedidos?status=READY&q=sal`, con una entrada nueva en el historial

### Requirement: Cambio de página
El listado SHALL indicar la página actual, cuántas hay y cuántos pedidos cumplen los filtros, y ofrecer la página anterior y la siguiente solo si existen. Cambiar de página MUST crear una entrada en el historial y conservar los filtros.

#### Scenario: Página siguiente
- **WHEN** en `/pedidos?status=READY`, con 3 páginas, se elige la siguiente
- **THEN** la dirección pasa a `/pedidos?status=READY&page=2`, y se ofrecen la anterior y la siguiente

#### Scenario: Primera y última página
- **WHEN** se ve la primera o la última página
- **THEN** no se ofrece la anterior o la siguiente, respectivamente

### Requirement: Navegación con el historial
«Atrás» y «Adelante» SHALL actualizar los resultados, el filtro marcado y el texto del campo de búsqueda según la URL.

#### Scenario: Atrás después de filtrar y buscar
- **WHEN** se busca «sal», se elige «Listo», se completa la búsqueda a «salud» y se pulsa «Atrás»
- **THEN** la dirección es `/pedidos?q=sal`, el campo dice «sal», el filtro marcado es «Todos» y se ven los resultados de «sal» en todos los estados

### Requirement: Búsqueda por cliente
Cada cambio en el campo de búsqueda SHALL actualizar `q` y los resultados sin crear una entrada en el historial, volver a la página 1 y conservar el estado elegido. El campo MUST conservar lo escrito y la posición del cursor. Al escribir seguido, la web MUST esperar una pausa y pedir solo los resultados del texto final. Elegir un estado o una página MUST NOT esperar.

#### Scenario: Escribir una búsqueda
- **WHEN** en `/pedidos?status=READY&page=2` se escribe «sal» letra por letra
- **THEN** la dirección termina en `/pedidos?status=READY&q=sal`, y un solo «Atrás» lleva a la entrada anterior a la búsqueda

#### Scenario: Escritura rápida
- **WHEN** en `/pedidos` se escribe «jorge» sin pausas entre las letras
- **THEN** el campo y la dirección cambian con cada letra, y la API recibe una sola petición, la de «jorge»

#### Scenario: Borrar la búsqueda
- **WHEN** se borra todo el texto
- **THEN** `q` desaparece de la dirección y se ven otra vez todos los pedidos del estado elegido

#### Scenario: Nombre y apellido
- **WHEN** se escribe «Salud Paredes»
- **THEN** el espacio no desaparece al escribirlo, y se ven los pedidos de «Salud Paredes»

#### Scenario: Corrección en medio del texto
- **WHEN** se escriben dos letras seguidas en medio de una palabra
- **THEN** ambas quedan juntas donde estaba el cursor

### Requirement: Búsqueda sin respuestas viejas
La pantalla SHALL mostrar solo el resultado de los filtros actuales, sin importar el orden en que lleguen las respuestas. Una petición reemplazada por otra MUST cancelarse. Los resultados anteriores que sigan visibles durante la espera MUST marcarse como en actualización.

#### Scenario: Respuestas en desorden
- **WHEN** se escribe «salu», luego «salud», y la respuesta de «salu» llega después que la de «salud»
- **THEN** en pantalla quedan solo los resultados de «salud»

#### Scenario: Petición reemplazada
- **WHEN** se escribe otra letra antes de recibir la respuesta anterior
- **THEN** la petición anterior se cancela, sin mostrar ningún error

### Requirement: Carga y error del listado
El listado SHALL mostrar un estado de carga mientras no tiene resultados y, si la petición falla, un error en español con el botón «Reintentar», que repite la consulta con los mismos filtros. Los dos MUST anunciarse a las tecnologías de asistencia.

#### Scenario: Consulta en curso
- **WHEN** se abre el listado y la respuesta aún no llega
- **THEN** aparece un mensaje de carga, y no el de listado vacío

#### Scenario: Fallo y reintento
- **WHEN** la consulta de `/pedidos?status=READY` falla y luego se pulsa «Reintentar» con el servicio recuperado
- **THEN** el error se reemplaza por los pedidos listos, y la dirección no cambia

#### Scenario: Respuesta con forma inesperada
- **WHEN** la API responde 200 con un cuerpo que no cumple el contrato compartido
- **THEN** aparece el estado de error, sin detalles técnicos

### Requirement: Listado vacío
Sin pedidos que mostrar, el listado SHALL distinguir entre un taller que aún no tiene pedidos y una búsqueda o filtro sin resultados. En el segundo caso MUST ofrecer quitar los filtros.

#### Scenario: Taller sin pedidos
- **WHEN** se abre `/pedidos` sin filtros y el taller no tiene pedidos
- **THEN** aparece «Aún no hay pedidos», sin la opción de quitar filtros

#### Scenario: Filtros sin resultados
- **WHEN** ningún pedido cumple `status=READY&q=zzz`
- **THEN** aparece «Ningún pedido coincide con estos filtros», y «Quitar filtros» lleva a `/pedidos`

#### Scenario: Quitar filtros sin resultados
- **WHEN** se quitan los filtros y la respuesta nueva aún no llega
- **THEN** aparece el estado de carga, y no «Aún no hay pedidos»

### Requirement: Página fuera de rango
Una página posterior a la última SHALL mostrar que esa página no existe y ofrecer volver a la primera con los mismos filtros.

#### Scenario: Página posterior a la última
- **WHEN** se abre `/pedidos?status=READY&page=9` y solo hay 2 páginas
- **THEN** aparece un aviso de que esa página no existe, y el enlace lleva a `/pedidos?status=READY`

### Requirement: Uso con teclado, lector de pantalla y celular
El listado SHALL poder usarse completo con el teclado, con foco visible y nombre en cada control, y sin desplazamiento horizontal en una pantalla de 320 píxeles. Los cambios de resultados MUST anunciarse. Si el control activado desaparece, el foco MUST pasar al título de los resultados.

#### Scenario: Página siguiente con teclado
- **WHEN** se activa «Siguiente» con Enter
- **THEN** el foco queda en el título de los resultados, y se anuncian la página y el total

#### Scenario: Reintentar con teclado
- **WHEN** se activa «Reintentar» con Enter
- **THEN** el foco queda en el título de los resultados y no se pierde

#### Scenario: Búsqueda con teclado
- **WHEN** se escribe en el campo de búsqueda y cambian los resultados
- **THEN** el foco sigue en el campo, y se anuncia cuántos pedidos hay

### Requirement: Accesos desde el listado
El listado SHALL ofrecer un enlace para registrar un pedido nuevo, también cuando no hay pedidos, y en cada pedido un enlace a su ficha con el nombre del cliente.

#### Scenario: Pedido nuevo
- **WHEN** un taller sin pedidos abre `/pedidos` y elige «Nuevo pedido»
- **THEN** la web muestra `/pedidos/nuevo`

#### Scenario: Ficha de un pedido
- **WHEN** se elige el cliente de un pedido del listado
- **THEN** la web muestra la ficha de ese pedido

### Requirement: Listado al día después de un cambio en la ficha
Al volver de la ficha, el listado SHALL reflejar el cambio de estado o la eliminación desde el primer momento, y consultar otra vez los pedidos. Un pedido que cambió de estado MUST NOT aparecer en un listado filtrado por el anterior. Si el cambio falló, el listado MUST mostrar el estado que tenía. Si el pedido había salido de un listado filtrado y mientras tanto cambió otro pedido de ese listado, puede faltar hasta que llegue la consulta.

#### Scenario: Volver al listado sin filtro de estado
- **WHEN** se abre un pedido desde `/pedidos`, avanza a `CUTTING` y se vuelve
- **THEN** el pedido aparece con «En corte», sin verse antes «Pendiente» ni un mensaje de carga

#### Scenario: Volver al listado filtrado por el estado anterior
- **WHEN** se abre un pedido desde `/pedidos?status=PENDING`, avanza a `CUTTING` y se vuelve
- **THEN** el pedido no aparece en ningún momento, y el total no lo cuenta

#### Scenario: Volver después de un fallo
- **WHEN** el cambio de estado falla y se vuelve al listado
- **THEN** el pedido aparece con el estado anterior

#### Scenario: Otro pedido avanzó durante el cambio
- **WHEN** falla el cambio de un pedido después de que otro del mismo listado, sin filtro de estado, avanzó a `CUTTING`
- **THEN** el primero aparece con su estado anterior y el segundo con «En corte», sin esperar a la consulta

#### Scenario: Volver antes de la respuesta
- **WHEN** se vuelve al listado con el cambio en curso, y la API responde después
- **THEN** el listado termina mostrando el estado que tiene la API, sin recargar la página

#### Scenario: Pedido eliminado
- **WHEN** se elimina un pedido y la web muestra el listado
- **THEN** el pedido no aparece en ningún momento

#### Scenario: Pedido eliminado sin que llegue la respuesta
- **WHEN** la API elimina el pedido, su respuesta se pierde, la ficha muestra «No encontramos el pedido» y se vuelve al listado
- **THEN** el pedido no aparece en ningún momento
