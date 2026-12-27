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

### Requirement: Avance del estado desde la ficha
La ficha SHALL ofrecer un botón que nombra el estado siguiente y lleva el pedido a él. El estado nuevo MUST verse en cuanto se pulsa, sin esperar la respuesta de la API, y anunciarse a las tecnologías de asistencia. Al terminar, la ficha MUST consultar otra vez el pedido.

#### Scenario: Respuesta que tarda
- **WHEN** se pulsa «Pasar a En corte» en un pedido en `PENDING` y la API aún no responde
- **THEN** la ficha ya muestra «En corte», y el botón dice «Pasar a En prueba»

#### Scenario: Cambio confirmado
- **WHEN** la API responde 200
- **THEN** la ficha sigue mostrando «En corte», sin ningún aviso de fallo, y consulta otra vez el pedido

#### Scenario: Consulta anterior al cambio
- **WHEN** al pulsar el botón hay una consulta del pedido en curso, y su respuesta llega después con el estado anterior
- **THEN** la ficha sigue mostrando el estado nuevo

#### Scenario: Solo con teclado
- **WHEN** se llega al botón con Tab y se pulsa Enter en un pedido en `PENDING`
- **THEN** el estado cambia, el foco sigue en el botón, y se anuncia «En corte»

### Requirement: Reversión si el cambio falla
Si el cambio falla, la ficha SHALL volver al estado anterior y mostrar un aviso, anunciado a las tecnologías de asistencia, que dice de quién es el pedido, qué cambio no se hizo y por qué, sin detalles técnicos. MUST poder intentarse otra vez. Si la consulta posterior muestra que el cambio sí se guardó, MUST verse ese estado, sin el aviso. Revertir MUST NOT deshacer otros cambios del pedido guardados mientras tanto.

#### Scenario: Fallo del servidor
- **WHEN** se pulsa «Pasar a En corte» en el pedido de «Lucía Fernández», en `PENDING`, y la API responde 500
- **THEN** la ficha vuelve a mostrar «Pendiente», y aparece «No pudimos pasar el pedido de Lucía Fernández a En corte. Ocurrió un error inesperado. Inténtalo de nuevo»

#### Scenario: Servicio sin conexión
- **WHEN** se pulsa el botón y la API no está disponible
- **THEN** la ficha vuelve al estado anterior con un aviso que lo explica, y los demás datos siguen visibles

#### Scenario: Reintento
- **WHEN** después de un fallo se pulsa otra vez el botón y la API responde 200
- **THEN** el aviso desaparece y la ficha muestra el estado nuevo

#### Scenario: Respuesta perdida
- **WHEN** la API guarda el cambio, pero la conexión se corta antes de que llegue su respuesta
- **THEN** la ficha termina mostrando «En corte», sin un aviso que diga que no se pudo

#### Scenario: Edición guardada durante el cambio
- **WHEN** con el cambio en curso se edita la prenda y se guarda, y después el cambio falla
- **THEN** la ficha vuelve al estado anterior con la prenda nueva, sin verse la de antes

#### Scenario: Sesión vencida
- **WHEN** la sesión venció y se pulsa el botón, por lo que la API responde 401
- **THEN** la web muestra `/login` y, al iniciar sesión, la ficha con el estado que tiene la API

### Requirement: Fallo después de salir de la ficha
Si el cambio falla cuando ya se salió de la ficha, el mismo aviso SHALL aparecer en la página del taller que esté abierta y anunciarse. MUST NOT mover el foco ni la posición de esa página. Lo escrito en un formulario MUST conservarse cuando el cambio termina, falle o no. El aviso MUST desaparecer al ir a otra página, y otro taller MUST NOT verlo.

#### Scenario: Volver al listado antes del fallo
- **WHEN** se pulsa «Pasar a En corte» en el pedido de «Lucía Fernández», se vuelve al listado y después la API responde 500
- **THEN** en el listado aparece «No pudimos pasar el pedido de Lucía Fernández a En corte. Ocurrió un error inesperado. Inténtalo de nuevo», y el pedido se ve con «Pendiente»

#### Scenario: Formulario a medio escribir
- **WHEN** el fallo llega mientras se escribe un pedido nuevo
- **THEN** aparece el aviso, y lo escrito y el foco siguen donde estaban

#### Scenario: Edición del mismo pedido a medio escribir
- **WHEN** con el cambio en curso se abre «Editar pedido» y se escribe, y después el cambio termina, bien o mal
- **THEN** el formulario sigue a la vista con lo escrito, y se puede guardar

#### Scenario: Cambio de página
- **WHEN** el aviso está a la vista y se va a otra página
- **THEN** el aviso desaparece

### Requirement: Pedido que ya había cambiado
Si la API responde 409, el aviso SHALL explicar que el pedido ya había cambiado, y la ficha MUST mostrar su estado real, consultado otra vez. El botón MUST seguir bloqueado hasta conocerlo.

#### Scenario: Avanzado en otra pestaña
- **WHEN** la ficha de «Lucía Fernández» muestra «Pendiente», el pedido ya está en `FITTING` y se pulsa «Pasar a En corte»
- **THEN** la ficha muestra «En prueba», el botón dice «Pasar a Listo», y aparece «El pedido de Lucía Fernández ya había cambiado. Su estado actual es En prueba»

#### Scenario: Mismo cambio hecho por otra persona
- **WHEN** la ficha muestra «Pendiente», el pedido ya está en `CUTTING` y se pulsa «Pasar a En corte»
- **THEN** la ficha muestra «En corte», y el aviso dice que ya había cambiado y que su estado actual es En corte

#### Scenario: Estado real que no se pudo consultar
- **WHEN** la API responde 409 y la consulta posterior falla
- **THEN** aparece «El pedido de Lucía Fernández ya había cambiado, pero no pudimos consultar su estado actual. Inténtalo de nuevo»

#### Scenario: Pedido eliminado en otra pestaña
- **WHEN** el pedido ya no existe y se pulsa el botón, por lo que la API responde 404
- **THEN** aparece «No encontramos el pedido» con un enlace al listado, sin otro aviso que lo repita

#### Scenario: La ficha ya decía que el pedido no existe
- **WHEN** la ficha muestra «No encontramos el pedido» con un cambio en curso, y después la API responde 404 al cambio
- **THEN** la ficha no vuelve a mostrar los datos del pedido ni agrega un aviso

### Requirement: Un cambio de estado a la vez
Mientras un cambio está en curso, el botón SHALL estar bloqueado, indicarlo a las tecnologías de asistencia y conservar el foco. MUST NOT enviarse otro cambio del mismo pedido, tampoco si se sale de la ficha y se vuelve a ella. Pulsar dos veces seguidas o mantener Enter MUST contar como una sola pulsación, aunque la API responda entre una y otra: un estado no se puede deshacer.

#### Scenario: Doble clic
- **WHEN** se pulsa el botón dos veces seguidas en un pedido en `PENDING`, y la API responde antes de la segunda
- **THEN** la API recibe una sola petición, y el pedido queda en `CUTTING`

#### Scenario: Clic repetido por una tecla mantenida
- **WHEN** el botón recibe un segundo clic 600 ms después del primero, sin que la página reciba la tecla
- **THEN** la API recibe una sola petición

#### Scenario: Enter mantenido
- **WHEN** se mantiene Enter durante 2 segundos en el botón de un pedido en `PENDING`
- **THEN** la API recibe una sola petición, y el pedido queda en `CUTTING`

#### Scenario: Salir y volver durante el cambio
- **WHEN** se pulsa el botón, se va al listado y se abre otra vez la ficha antes de que la API responda
- **THEN** el botón sigue bloqueado, y pulsarlo no envía nada

### Requirement: Pedido entregado
La ficha de un pedido en `DELIVERED` MUST NOT ofrecer un cambio de estado. Si el botón desaparece cuando tiene el foco, el foco SHALL pasar al título de la ficha. Si el foco está en otro control, MUST NOT moverse.

#### Scenario: Entregar con teclado
- **WHEN** se pulsa Enter en «Pasar a Entregado»
- **THEN** la ficha muestra «Entregado», el botón desaparece y el foco queda en el título

#### Scenario: Fallo al entregar
- **WHEN** se pulsa «Pasar a Entregado» y la API responde 500
- **THEN** la ficha vuelve a mostrar «Listo» con su botón y el aviso, y el foco sigue en el título

#### Scenario: Pedido entregado en otra pestaña
- **WHEN** el foco está en «Editar pedido» y, al volver a la pestaña, el pedido ya está en `DELIVERED`
- **THEN** el botón desaparece, y el foco sigue en «Editar pedido»

### Requirement: Fallo simulado desde la ficha
En modo prueba, la ficha SHALL mostrar la casilla «Simular fallo del servidor» junto al botón de estado. Con la casilla marcada, el cambio de estado MUST enviarse con el encabezado `X-Simulate-Failure: 1`; sin marcar, sin él. El modo prueba MUST estar activo solo si `VITE_TEST_MODE` es `true`.

#### Scenario: Casilla marcada
- **WHEN** en modo prueba se marca la casilla y se pulsa «Pasar a En corte», con el fallo permitido en la API
- **THEN** la petición lleva el encabezado, la ficha vuelve a «Pendiente» y aparece el aviso

#### Scenario: Casilla sin marcar
- **WHEN** en modo prueba se desmarca la casilla y se pulsa el botón
- **THEN** la petición no lleva el encabezado, y el pedido avanza

#### Scenario: Fuera del modo prueba
- **WHEN** `VITE_TEST_MODE` no está definida, o su valor es `false` o `1`
- **THEN** la casilla no aparece, y ninguna petición lleva el encabezado

### Requirement: Confirmación antes de eliminar
«Eliminar pedido» SHALL abrir un diálogo modal que nombra al cliente y advierte que no se puede deshacer, con el foco en «Cancelar». Cancelar o pulsar Escape MUST cerrarlo sin eliminar nada y devolver el foco a «Eliminar pedido».

#### Scenario: Abrir el diálogo
- **WHEN** se pulsa «Eliminar pedido» en la ficha de «Lucía Fernández»
- **THEN** se abre un diálogo con título y descripción que nombra a «Lucía Fernández», el foco queda en «Cancelar», y la API no recibe nada

#### Scenario: Cancelar
- **WHEN** se pulsa «Cancelar» o Escape
- **THEN** el diálogo se cierra, el foco vuelve a «Eliminar pedido», la API no recibe nada y el pedido sigue en la ficha

#### Scenario: Saltar a la ficha de otro pedido
- **WHEN** el diálogo está abierto y se salta en el historial a la ficha de otro pedido
- **THEN** aparece la otra ficha con el foco en su título, sin el diálogo

### Requirement: Resultado de la eliminación
Al confirmar, la web SHALL esperar la respuesta de la API sin quitar el pedido, indicarlo e ignorar otra confirmación. Si se elimina, MUST llevar al listado del que se vino, con un aviso. Si falla, MUST cerrar el diálogo y mostrar un aviso en la ficha, con el pedido todavía visible. La ficha de un pedido eliminado MUST NOT quedar a la vista, tampoco si se salió de ella y se volvió durante la espera.

#### Scenario: Respuesta que tarda
- **WHEN** se confirma y la API aún no responde
- **THEN** el diálogo sigue abierto con «Eliminando…», y pulsar otra vez «Sí, eliminar» no envía otra petición

#### Scenario: Salir y volver durante la espera
- **WHEN** se confirma, se sale de la ficha con «Atrás», se abre otra vez y después la API responde 204
- **THEN** aparece «No encontramos el pedido» con un enlace al listado

#### Scenario: Saltar a otra ficha y volver durante la espera
- **WHEN** se confirma, se salta en el historial a la ficha de otro pedido, se vuelve y después la API confirma la eliminación
- **THEN** aparece «No encontramos el pedido» con un enlace al listado, y no los datos del pedido

#### Scenario: Pedido eliminado
- **WHEN** se llegó a la ficha desde `/pedidos?status=READY&page=2`, se confirma y la API responde 204
- **THEN** la web muestra `/pedidos?status=READY&page=2` con «Pedido eliminado» y el foco en el título

#### Scenario: Fallo al eliminar
- **WHEN** se confirma y la API responde 500
- **THEN** el diálogo se cierra, el foco vuelve a «Eliminar pedido», aparece «No pudimos eliminar el pedido. Ocurrió un error inesperado. Inténtalo de nuevo» y los datos siguen visibles

#### Scenario: Pedido que ya no existía
- **WHEN** el pedido se eliminó antes en otra pestaña, se confirma y la API responde 404
- **THEN** aparece «No encontramos el pedido» con un enlace al listado

### Requirement: Copia del enlace de seguimiento
La ficha SHALL ofrecer un botón que copia la dirección completa de `/seguimiento/:token`, con el dominio, y avisar del resultado a la vista y a las tecnologías de asistencia. Si el navegador no permite copiar, MUST mostrarse la dirección completa en un campo que se pueda alcanzar y seleccionar con el teclado.

#### Scenario: Enlace copiado
- **WHEN** se pulsa «Copiar enlace de seguimiento» en `https://taller.test`
- **THEN** el portapapeles contiene `https://taller.test/seguimiento/` seguido del token del pedido, y aparece «Enlace copiado»

#### Scenario: El navegador no permite copiar
- **WHEN** el navegador rechaza la copia o no tiene portapapeles
- **THEN** aparece un aviso de que no se pudo copiar, con la dirección completa a la vista en el campo «Enlace de seguimiento»

#### Scenario: Copiar a mano con el teclado
- **WHEN** después de ese aviso se pulsa Tab en el botón
- **THEN** el foco pasa al campo, con toda la dirección seleccionada

#### Scenario: Copiar dos veces
- **WHEN** se pulsa el botón otra vez con «Enlace copiado», o el aviso de que no se pudo, a la vista
- **THEN** el aviso se anuncia de nuevo

#### Scenario: Saltar a otra ficha después de copiar
- **WHEN** se copia el enlace de un pedido y se salta en el historial a la ficha de otro
- **THEN** la otra ficha no muestra «Enlace copiado» ni la dirección
