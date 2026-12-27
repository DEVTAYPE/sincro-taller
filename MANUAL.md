# Manual de Sincro Taller

Para quien cose y atiende el taller.

- [1. Para qué sirve](#1-para-qué-sirve)
- [2. Cómo entrar](#2-cómo-entrar)
- [3. Paso a paso](#3-paso-a-paso)
- [4. Qué ve tu cliente en su enlace](#4-qué-ve-tu-cliente-en-su-enlace)
- [5. Errores comunes](#5-errores-comunes)

En este manual, los **botones y campos** van en negrita, y los «mensajes de la app», entre comillas. Los dos están escritos igual que en la pantalla.

## 1. Para qué sirve

Sincro Taller guarda los pedidos de tu taller de costura. Cada pedido tiene su ficha: la pantalla con el cliente, la prenda, las medidas, la fecha de entrega, el total, el adelanto y el saldo. En la ficha también marcas en qué va el trabajo, desde que lo recibes hasta que lo entregas. Y de ahí copias un enlace para que tu cliente vea cómo va su prenda sin tener que llamarte.

## 2. Cómo entrar

1. Abre el navegador, el programa con el que entras a internet.
2. Escribe esta dirección arriba, en la barra: <http://localhost:8080>
3. Escribe el correo y la contraseña de ejemplo:

   | Campo | Qué escribir |
   | --- | --- |
   | **Correo** | `rosa@taller.test` |
   | **Contraseña** | `costura-rosa-2026` |

4. Pulsa **Ingresar**.

   ![Pantalla «Iniciar sesión», con los campos Correo y Contraseña vacíos y, debajo, el botón azul Ingresar.](docs/manual/login.png)

5. Verás la pantalla **Pedidos**, con pedidos de ejemplo para practicar.

   ![Pantalla «Pedidos» del Taller Rosa. Arriba están el botón Nuevo pedido, el campo Buscar por cliente y los botones de cada estado. Debajo, una lista con cliente, prenda, estado, entrega y saldo. Al final, el botón Siguiente.](docs/manual/order-list.png)

Para salir, pulsa **Cerrar sesión**, arriba a la derecha. Si no sales, la app te vuelve a pedir la contraseña a los 7 días.

**Ten en cuenta:**

- La dirección solo funciona en la computadora donde está instalada la app, y con la app encendida. Si la página no abre, avisa a quien la instaló.
- Este usuario es para practicar y su contraseña es pública. No guardes con él datos reales de tus clientes.

## 3. Paso a paso

### Crear un pedido

1. En la pantalla **Pedidos**, pulsa **Nuevo pedido**.
2. Llena **Cliente**, **Teléfono**, **Prenda** y **Fecha de entrega**.
3. Escribe las medidas que necesites, en centímetros. Deja vacías las que no uses. Para los decimales usa punto: `91.5`.
4. Llena **Total en soles** y **Adelanto en soles**. Si no hubo adelanto, escribe `0`. El saldo se calcula solo.
5. Si quieres, escribe algo en **Notas (opcional)**. Tu cliente no las ve.

   ![Pantalla «Nuevo pedido» llena con el ejemplo de Valeria Núñez: un vestido de gala, cuatro medidas, total 350.50, adelanto 100 y saldo S/ 250.50. Abajo están los botones Crear pedido y Cancelar.](docs/manual/new-order.png)

6. Pulsa **Crear pedido**.
7. Se abre la ficha, con el aviso «Pedido creado». Todo pedido nuevo empieza en **Pendiente**.

   ![Ficha «Pedido de Valeria Núñez» con el aviso verde «Pedido creado». Arriba están los botones Pasar a En corte, Editar pedido, Volver a los pedidos y Copiar enlace de seguimiento. Debajo, los datos, las medidas y las notas. Al final, el botón rojo Eliminar pedido.](docs/manual/order-created.png)

Para salir sin guardar, pulsa **Cancelar**.

La casilla **Simular fallo del servidor** es solo para hacer pruebas. Déjala sin marcar.

### Buscar y filtrar

1. En la pantalla **Pedidos**, escribe el nombre, o una parte, en **Buscar por cliente**. La lista cambia sola.

   ![Pantalla «Pedidos» con «vale» escrito en Buscar por cliente. La lista muestra un solo pedido, el de Valeria Núñez.](docs/manual/search.png)

2. Para volver a ver todos, borra lo que escribiste.
3. Para ver solo los pedidos de un estado, pulsa su botón: **Pendiente**, **En corte**, **En prueba**, **Listo** o **Entregado**.

   ![Pantalla «Pedidos» con el botón En prueba marcado en azul. La lista muestra tres pedidos, todos en prueba.](docs/manual/status-filter.png)

4. Para quitar ese filtro, pulsa **Todos**.
5. Para abrir la ficha de un pedido, pulsa el nombre del cliente.

**Ten en cuenta:**

- Puedes buscar un nombre y elegir un estado a la vez.
- Las tildes y la ñ cuentan: `nunez` no encuentra a Núñez. Las mayúsculas dan igual.
- La lista va por fecha de entrega, de la más antigua a la más lejana. Muestra 10 pedidos por página.
- Para cambiar de página, pulsa **Siguiente** o **Anterior**.

### Avanzar el estado

Un pedido pasa por cinco estados, siempre en este orden:

**Pendiente** → **En corte** → **En prueba** → **Listo** → **Entregado**

1. Abre la ficha del pedido.
2. Pulsa el botón azul de arriba. Su texto dice a qué estado va a pasar, por ejemplo **Pasar a En corte**.
3. Mira el dato **Estado** de la ficha: ya muestra el nuevo.

   ![Ficha de Valeria Núñez con el estado En corte. El botón azul ahora dice Pasar a En prueba.](docs/manual/status-advanced.png)

**Cuidado:** la app no pregunta antes de avanzar, y un estado no se puede devolver. Tampoco se puede saltar uno. En **Entregado** el botón azul ya no aparece, porque no hay más estados.

### Editar un pedido

1. Abre la ficha del pedido.
2. Pulsa **Editar pedido**.
3. Cambia lo que necesites. Por ejemplo, si te dieron 100 soles y ahora te dan 100 más, escribe `200` en **Adelanto en soles**.

   ![Pantalla «Editar pedido» con los datos de Valeria Núñez. El adelanto cambió a 200 y el saldo muestra S/ 150.50. Abajo están los botones Guardar cambios y Cancelar.](docs/manual/edit-order.png)

4. Pulsa **Guardar cambios**.
5. Vuelves a la ficha, con el aviso «Cambios guardados».

Para salir sin guardar, pulsa **Cancelar**. El enlace de tu cliente sigue siendo el mismo.

### Compartir el seguimiento

1. Abre la ficha del pedido.
2. Pulsa **Copiar enlace de seguimiento**.
3. Aparece el aviso «Enlace copiado».

   ![Ficha de Valeria Núñez con el aviso verde «Enlace copiado» debajo del botón Copiar enlace de seguimiento.](docs/manual/tracking-link-copied.png)

4. Pega el enlace en un mensaje para tu cliente. La app no lo envía por ti.

**Cuidado:** si entras con la dirección de este manual, el enlace solo abre en tu misma computadora. En el celular de tu cliente no abrirá. Para eso, la app tiene que estar publicada en internet: pregúntale a quien la instaló.

### Eliminar un pedido

1. Abre la ficha del pedido.
2. Baja hasta el final y pulsa **Eliminar pedido**.
3. La app pregunta «¿Eliminar este pedido?».

   ![Pregunta «¿Eliminar este pedido?» sobre la ficha de Valeria Núñez. Avisa que su enlace de seguimiento dejará de funcionar y que no se puede deshacer. Tiene los botones Cancelar y Sí, eliminar.](docs/manual/delete-order.png)

4. Pulsa **Sí, eliminar**. Si te arrepientes, pulsa **Cancelar**.
5. Vuelves a la lista, con el aviso «Pedido eliminado».

**Cuidado:** un pedido eliminado no se puede recuperar, y el enlace de tu cliente deja de funcionar.

Los pedidos de ejemplo que elimines vuelven a aparecer cuando se reinicia la app. Los que creaste tú, no.

## 4. Qué ve tu cliente en su enlace

Tu cliente abre el enlace sin correo ni contraseña. Solo puede mirar: no puede cambiar nada.

![El enlace visto en un celular: «Seguimiento del pedido», con la prenda, los cinco estados y En corte marcado como estado actual, la entrega y el saldo.](docs/manual/customer-tracking.png)

| Sí ve | No ve |
| --- | --- |
| La prenda | Su nombre ni su teléfono |
| Los cinco estados, con el de ahora marcado «(estado actual)» | Las medidas |
| La fecha de entrega | Tus notas |
| El saldo. Si ya no debe nada, dice «Pagado» | El total ni el adelanto |
| | El nombre de tu taller ni tus otros pedidos |

**Ten en cuenta:**

- Si cambias el pedido, tu cliente verá lo nuevo cuando vuelva a abrir el enlace. La app no le avisa.
- Cualquiera que tenga el enlace puede abrirlo. Envíalo solo a tu cliente.

## 5. Errores comunes

### Al entrar

| Mensaje | Qué significa | Qué hacer |
| --- | --- | --- |
| «Correo o contraseña incorrectos» | Uno de los dos no es el correcto. | Escríbelos otra vez. En la contraseña, las mayúsculas cuentan. |
| «Ingresa un correo válido, como nombre@ejemplo.com» | Al correo le falta una parte, como la @. | Corrígelo y pulsa **Ingresar**. |

### Al llenar un pedido

El mensaje sale en rojo, debajo del dato que hay que corregir. Mientras haya uno, el pedido no se guarda. Corrige todos y pulsa otra vez **Crear pedido** o **Guardar cambios**.

![Pantalla «Nuevo pedido» con cinco mensajes en rojo: el teléfono es muy corto, falta la fecha de entrega, la cintura y el total tienen coma, y falta el adelanto.](docs/manual/form-errors.png)

| Mensaje | Qué significa | Qué hacer |
| --- | --- | --- |
| «Ingresa el nombre del cliente», «Ingresa la prenda», «Ingresa la fecha de entrega» o «Ingresa el total» | Dejaste vacío un dato obligatorio. | Llénalo. |
| «Ingresa un teléfono de 6 a 15 dígitos, separados solo por un espacio o un guion» | Faltan o sobran números, o hay letras u otros signos. | Escribe solo el número, como `900 000 026`. |
| «Ingresa una fecha que exista, con día, mes y año» | La fecha está incompleta o no existe, como el 31 de febrero. | Escribe los tres datos. |
| «Ingresa la medida en números y sin comas, como 68.5» | Usaste coma o letras. | Usa punto y no escribas «cm». |
| «Ingresa una medida entre 1 y 300 cm» | La medida es muy chica o muy grande. | Revisa si falta o sobra una cifra. |
| «Ingresa el total sin comas y con máximo 2 decimales, como 1200.50» | Usaste coma, letras o el signo S/. | Escribe `1200`, no `1,200`. |
| «Ingresa el adelanto. Si no hubo, escribe 0» | Dejaste vacío el adelanto. | Escribe el monto, o `0`. |
| «El adelanto no puede superar el total» | El adelanto es mayor que el precio. | Revisa los dos montos. |

### Al guardar, avanzar, copiar o eliminar

![Ficha de Marta Quispe con un aviso rojo arriba: «No pudimos pasar el pedido de Marta Quispe a En corte. Ocurrió un error inesperado. Inténtalo de nuevo». El estado sigue en Pendiente.](docs/manual/status-failure.png)

| Mensaje | Qué significa | Qué hacer |
| --- | --- | --- |
| «No pudimos pasar el pedido de Marta Quispe a En corte. Ocurrió un error inesperado. Inténtalo de nuevo» | El cambio no se guardó. El pedido sigue en su estado anterior. | Pulsa otra vez el botón azul. |
| «El pedido de Marta Quispe ya había cambiado. Su estado actual es En corte» | Alguien lo avanzó desde otra ventana. | Mira el estado antes de avanzar otra vez. |
| «No pudimos confirmar si el pedido se creó. Búscalo en tus pedidos antes de guardar otra vez» | Se cortó la conexión. El pedido pudo guardarse o no. | Pulsa **Buscar el pedido en otra pestaña**. Si aparece, no lo guardes de nuevo. Si no aparece, vuelve y pulsa **Crear pedido**. |
| «Debes iniciar sesión» | Pasaron 7 días o cerraste la sesión en otra ventana. Lo que escribiste sigue ahí. | Pulsa **Iniciar sesión en otra pestaña** y entra. Luego vuelve al pedido y guárdalo. |
| «No pudimos copiar el enlace. Cópialo a mano» | El navegador no dejó copiar. | Debajo aparece **Enlace de seguimiento**. Púlsalo y copia el texto. |
| «No pudimos eliminar el pedido. Ocurrió un error inesperado. Inténtalo de nuevo» | El pedido sigue guardado. | Vuelve a pulsar **Eliminar pedido**. |

### Al buscar o abrir un pedido

| Mensaje | Qué significa | Qué hacer |
| --- | --- | --- |
| «Ningún pedido coincide con estos filtros» | No hay pedidos con ese nombre y ese estado. | Revisa las tildes, o pulsa **Quitar filtros**. |
| «No encontramos el pedido» | Ese pedido ya se eliminó. | Pulsa **Volver a los pedidos**. |
| «No pudimos cargar el pedido» | La app no pudo traer los datos. El pedido no se perdió. | Pulsa **Reintentar**. |
| «Este enlace no es válido» | Lo ve tu cliente. El enlace está incompleto o eliminaste el pedido. | Si el pedido existe, copia el enlace otra vez y envíaselo. |

### En cualquier pantalla

| Mensaje | Qué significa | Qué hacer |
| --- | --- | --- |
| «No pudimos conectar con el servicio. Inténtalo de nuevo más tarde» | La app está apagada o no hay conexión. | Espera un momento y prueba otra vez. Si sigue igual, avisa a quien la instaló. |
| «Ocurrió un error inesperado. Inténtalo de nuevo» | La app falló al hacer lo que pediste. | Prueba otra vez. Si se repite, avisa a quien la instaló. |
