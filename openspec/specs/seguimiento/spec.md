# seguimiento Specification

## Purpose

Permite que el cliente final consulte cómo va su pedido con el enlace que le da el taller, sin iniciar sesión y sin ver datos que no le corresponden.

## Requirements

### Requirement: Consulta pública de un pedido
`GET /api/tracking/:token` SHALL responder 200, sin exigir sesión, con exactamente `garment`, `status`, `dueDate` y `balanceCents`. MUST NOT incluir medidas, teléfono, notas, nombre del cliente, importes por separado ni identificadores.

#### Scenario: Enlace válido sin sesión
- **WHEN** un cliente sin sesión consulta el token de un pedido con medidas, teléfono y notas
- **THEN** responde 200 con exactamente esos cuatro campos y no entrega una cookie de sesión

#### Scenario: Pedido actualizado
- **WHEN** el taller avanza el estado del pedido y el cliente vuelve a consultar su enlace
- **THEN** recibe el estado nuevo

### Requirement: Enlace inválido
Un token que no corresponde a ningún pedido SHALL responder 404 con «Este enlace no es válido».

#### Scenario: Token inexistente
- **WHEN** se consulta un token con el formato correcto que no existe, un texto cualquiera o el `id` de un pedido
- **THEN** responde 404 con ese mensaje

#### Scenario: Pedido eliminado
- **WHEN** el taller elimina un pedido y se consulta su enlace
- **THEN** responde 404 con ese mensaje

### Requirement: Seguimiento de solo lectura
La ruta de seguimiento MUST NOT permitir cambios en el pedido.

#### Scenario: Intento de modificación
- **WHEN** se envía `POST`, `PUT`, `PATCH` o `DELETE` a `/api/tracking/:token` con un token válido
- **THEN** responde 404 y el pedido no cambia

### Requirement: Página pública de seguimiento
`/seguimiento/:token` SHALL abrirse sin sesión y sin consultar de quién es. MUST NOT mostrar la cabecera del taller ni enlaces internos, tampoco a un taller con la sesión iniciada. MUST pedir a los buscadores que no la incluyan en sus resultados.

#### Scenario: Acceso sin sesión
- **WHEN** alguien sin sesión abre `/seguimiento/:token` con un enlace válido
- **THEN** ve el pedido en esa misma dirección, la web no consulta `/api/auth/me` y la página lleva la indicación `noindex`

### Requirement: Datos que ve el cliente
La página SHALL mostrar únicamente prenda, estado, fecha de entrega y saldo en soles. Un saldo de cero MUST mostrarse como «Pagado».

#### Scenario: Pedido con saldo
- **WHEN** un taller con la sesión iniciada abre el enlace de un vestido de novia en `CUTTING`, con `dueDate` `2026-12-25` y saldo 25000
- **THEN** ve «Vestido de novia», el estado, «25 dic. 2026» y «S/ 250.00», sin ningún otro dato del pedido, sin la cabecera del taller y sin enlaces

#### Scenario: Pedido pagado
- **WHEN** el saldo del pedido es 0
- **THEN** en el saldo dice «Pagado», sin ningún importe

### Requirement: Estado actual dentro del recorrido
La página SHALL mostrar los cinco estados en español como una lista ordenada, en el orden en que avanza un pedido. El actual MUST distinguirse con un texto visible y como paso actual para las tecnologías de asistencia, no solo con color.

#### Scenario: Pedido en corte
- **WHEN** el pedido está en `CUTTING`
- **THEN** la lista dice «Pendiente», «En corte (estado actual)», «En prueba», «Listo» y «Entregado», y solo «En corte» lleva `aria-current="step"`

### Requirement: Carga, error y enlace no válido en la página de seguimiento
Sin datos que mostrar, la página SHALL indicar que está cargando, que la consulta falló, con «Reintentar», o que el enlace no es válido, sin «Reintentar». Los tres MUST anunciarse a las tecnologías de asistencia, sin detalles técnicos.

#### Scenario: Fallo y reintento
- **WHEN** la consulta falla y se pulsa «Reintentar» con el servicio recuperado
- **THEN** el error se reemplaza por «Cargando el pedido…» y después por los datos del pedido, con el foco en el título

#### Scenario: Enlace no válido
- **WHEN** la API responde 404
- **THEN** aparece «Este enlace no es válido», con el foco en ese título, sin «Reintentar» y sin enlaces

### Requirement: Actualización al volver a la pestaña
Con los datos a la vista, volver a la pestaña SHALL consultar otra vez el pedido, también si la consulta anterior falló. Un fallo MUST NOT quitar los datos de la pantalla. Un estado nuevo MUST anunciarse a las tecnologías de asistencia. Si el enlace dejó de ser válido, la página MUST decirlo en lugar de mostrar los datos.

#### Scenario: Estado nuevo después de una actualización fallida
- **WHEN** la consulta falla al volver a la pestaña, el taller pasa el pedido de `CUTTING` a `FITTING` y se vuelve otra vez
- **THEN** los datos siguen visibles tras el fallo, y después la lista muestra «En prueba (estado actual)» y lo anuncia

#### Scenario: Pedido eliminado con la página abierta
- **WHEN** el taller elimina el pedido y se vuelve a la pestaña
- **THEN** aparece «Este enlace no es válido» en lugar de los datos, con el foco en ese título

### Requirement: Seguimiento en un celular
La página MUST NOT tener desplazamiento horizontal en una pantalla de 320 píxeles.

#### Scenario: Prenda con un texto largo
- **WHEN** se abre a 320 píxeles de ancho el enlace de un pedido cuya prenda tiene 100 caracteres sin espacios
- **THEN** el texto se parte en varias líneas y la página no se desplaza hacia los lados
