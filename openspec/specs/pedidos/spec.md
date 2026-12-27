# pedidos Specification

## Purpose

Permite que un taller registre, consulte, busque, corrija y elimine sus pedidos, con las mismas reglas de validación en el formulario y en la API, y sin acceso a los pedidos de otros talleres.

## Requirements

### Requirement: Pedidos solo con sesión
Todas las rutas de `/api/orders` SHALL exigir una sesión válida antes de validar los datos enviados. Un cuerpo que no se puede leer, como un JSON mal formado, se rechaza antes de comprobar la sesión, con el error que describe `errores-de-la-api`.

#### Scenario: Petición sin sesión
- **WHEN** un cliente sin sesión usa cualquiera de las rutas de `/api/orders`, con datos válidos o inválidos en un cuerpo que se puede leer
- **THEN** responde 401 con «Debes iniciar sesión» y no modifica ningún pedido

### Requirement: Aislamiento entre talleres
Un taller SHALL acceder solo a sus propios pedidos. Un pedido de otro taller MUST responder 404 con «No encontramos el pedido», igual que uno inexistente, para no revelar que existe.

#### Scenario: Pedido de otro taller
- **WHEN** un taller consulta, edita, elimina o cambia de estado un pedido de otro taller
- **THEN** responde 404 con el mismo cuerpo que un pedido inexistente, y el pedido no cambia

#### Scenario: Identificador con formato inválido
- **WHEN** se consulta `/api/orders/abc`
- **THEN** responde 404 con «No encontramos el pedido»

#### Scenario: Listado de cada taller
- **WHEN** dos talleres con pedidos consultan el listado, también buscando un cliente que ambos tienen
- **THEN** cada uno recibe solo sus pedidos, y `total` cuenta solo los suyos

### Requirement: Datos de un pedido
`GET /api/orders/:id` SHALL responder 200 con `id`, `customerName`, `customerPhone`, `garment`, `measurements`, `dueDate`, `totalCents`, `depositCents`, `balanceCents`, `status`, `trackingToken` y `notes`. Los importes MUST ser enteros en céntimos, y el saldo MUST ser el total menos el adelanto. Sin notas, `notes` MUST ser `null`.

#### Scenario: Consulta de un pedido propio
- **WHEN** un taller consulta un pedido suyo con total de 35000 céntimos y adelanto de 10000
- **THEN** responde 200 con exactamente esos campos y `balanceCents` igual a 25000

### Requirement: Creación de un pedido
`POST /api/orders` SHALL crear el pedido para el taller de la sesión, en estado `PENDING` y con un token de seguimiento nuevo, y responder 201 con sus datos.

#### Scenario: Pedido válido
- **WHEN** un taller envía un pedido con datos válidos
- **THEN** responde 201 con el pedido en `PENDING`, y consultarlo por su `id` devuelve los mismos datos

#### Scenario: Campos que no se pueden elegir
- **WHEN** el cuerpo incluye además `status`, `userId` o `trackingToken`
- **THEN** se ignoran: el pedido queda en `PENDING`, pertenece al taller de la sesión y su token lo genera el servidor

### Requirement: Validación compartida del pedido
La creación y la edición SHALL validar los datos con el esquema que usa el formulario y responder 400 con el mismo mensaje en cada campo inválido, sin guardar nada. El mensaje de un dato que se escribe en el formulario MUST decir cómo corregirlo.

#### Scenario: Campos ausentes
- **WHEN** se envía un pedido sin ningún campo
- **THEN** responde 400 con un mensaje en `customerName`, `customerPhone`, `garment`, `measurements`, `dueDate`, `total` y `deposit`, idénticos a los del esquema

#### Scenario: Textos vacíos o con espacios alrededor
- **WHEN** `customerName` solo contiene espacios, o contiene un nombre con espacios alrededor
- **THEN** en el primer caso responde 400 con «Ingresa el nombre del cliente», y en el segundo guarda el nombre sin esos espacios

#### Scenario: Teléfono inválido
- **WHEN** `customerPhone` es `12345`, `(01) 234-5678`, `900.000.004`, `01 - 2345678` o `novecientos`
- **THEN** responde 400 con «Ingresa un teléfono de 6 a 15 dígitos, separados solo por un espacio o un guion» en `customerPhone`

#### Scenario: Edición con datos inválidos
- **WHEN** se edita un pedido con los mismos datos inválidos que en una creación
- **THEN** responde 400 con los mismos mensajes, y el pedido no cambia

### Requirement: Importes en soles sin errores de redondeo
`total` y `deposit` SHALL recibirse como texto en soles, con punto decimal y máximo 2 decimales, y guardarse en céntimos exactos. El total MUST ser mayor que cero y no superar 999999.99.

#### Scenario: Conversión exacta
- **WHEN** se envía `total` con `19.99`, `350.5` o `350`
- **THEN** `totalCents` es 1999, 35050 o 35000, respectivamente

#### Scenario: Formato inválido
- **WHEN** `total` y `deposit` son `12.345`, `1,200.50`, `-5`, `1e3` o un número en vez de un texto
- **THEN** responde 400 con «Ingresa el total sin comas y con máximo 2 decimales, como 1200.50» en `total` e «Ingresa el adelanto sin comas y con máximo 2 decimales, como 100.50» en `deposit`

#### Scenario: Total fuera de los límites
- **WHEN** `total` es `0` o `1000000`
- **THEN** responde 400 en `total` con «El total debe ser mayor que cero» o «El total no puede superar S/ 999999.99», respectivamente

### Requirement: Adelanto menor o igual al total
El adelanto SHALL ser obligatorio, puede ser cero y MUST NOT superar el total. Esta regla MUST comprobarse aunque haya errores en otros campos.

#### Scenario: Adelanto mayor que el total
- **WHEN** `total` es `100` y `deposit` es `100.01`
- **THEN** responde 400 con «El adelanto no puede superar el total» en `deposit`

#### Scenario: Adelanto mayor que el total y otro campo inválido
- **WHEN** además falta el nombre del cliente
- **THEN** `errors` contiene los dos mensajes, uno en `customerName` y otro en `deposit`

#### Scenario: Adelanto en el límite
- **WHEN** el adelanto es cero o igual al total
- **THEN** el pedido se guarda, con saldo igual al total o a cero, respectivamente

### Requirement: Fecha de entrega sin zona horaria
`dueDate` SHALL enviarse y recibirse como `YYYY-MM-DD`, y MUST conservar el mismo día sin importar la zona horaria del servidor. Se aceptan fechas pasadas, entre los años 2000 y 2099.

#### Scenario: Mismo día en cualquier zona horaria
- **WHEN** se guarda y se consulta un pedido con `dueDate` `2026-12-25` en un servidor con hora de Lima (UTC−5) o de Kiritimati (UTC+14)
- **THEN** la respuesta y la base contienen `2026-12-25`

#### Scenario: Fecha inválida
- **WHEN** `dueDate` es `2026-02-29`, `25/12/2026` o incluye una hora
- **THEN** responde 400 con «Ingresa una fecha que exista, con día, mes y año» en `dueDate`

#### Scenario: Año fuera de los límites
- **WHEN** `dueDate` es `1999-12-31`, `2100-01-01`, o lo que entrega un campo de fecha al escribir el año `26` o `20266`: `0026-12-25` y `20266-12-25`
- **THEN** responde 400 con «El año debe estar entre 2000 y 2099» en `dueDate`

### Requirement: Medidas del pedido
`measurements` SHALL ser un objeto con cualquiera de las claves `bust`, `waist`, `hips`, `length`, `neck`, `chest`, `shoulder`, `sleeve` y `rise`, cada una con un número de centímetros entre 1 y 300. El objeto puede estar vacío: el pedido se registra antes de medir.

#### Scenario: Medida fuera de rango
- **WHEN** `measurements.bust` es `0` o `301`
- **THEN** responde 400 con «Ingresa una medida entre 1 y 300 cm» en `measurements.bust`

#### Scenario: Medida que no es un número
- **WHEN** `measurements.bust` es un texto
- **THEN** responde 400 con «Ingresa la medida en números y sin comas, como 68.5» en `measurements.bust`

#### Scenario: Medida desconocida
- **WHEN** `measurements` incluye una clave que no está en la lista
- **THEN** responde 400 con «Revisa las medidas» en `measurements`, en vez de descartarla sin aviso

#### Scenario: Pedido sin medidas
- **WHEN** `measurements` es `{}`
- **THEN** el pedido se guarda y devuelve `measurements` vacío

### Requirement: Edición de un pedido
`PUT /api/orders/:id` SHALL reemplazar los datos del pedido y responder 200 con el resultado. MUST NOT cambiar su estado ni su token de seguimiento.

#### Scenario: Edición válida
- **WHEN** un taller edita un pedido en `CUTTING` y el cuerpo incluye `status` con `READY`
- **THEN** responde 200 con los datos nuevos, el estado `CUTTING` y el mismo token

#### Scenario: Notas eliminadas
- **WHEN** se edita un pedido con notas y `notes` llega vacío o ausente
- **THEN** `notes` pasa a ser `null`

### Requirement: Eliminación de un pedido
`DELETE /api/orders/:id` SHALL eliminar el pedido y responder 204, sin importar su estado.

#### Scenario: Pedido eliminado
- **WHEN** un taller elimina un pedido suyo y luego lo consulta o lo elimina otra vez
- **THEN** la eliminación responde 204, y las peticiones siguientes, 404

### Requirement: Listado paginado y estable
`GET /api/orders` SHALL responder 200 con `orders`, `total`, `page` y `totalPages`, en páginas de 10 pedidos. El orden MUST ser por fecha de entrega ascendente y, con la misma fecha, por `id`. `total` cuenta los pedidos que cumplen los filtros.

#### Scenario: Varias páginas con la misma fecha
- **WHEN** un taller con 25 pedidos para el mismo día recorre las páginas 1, 2 y 3
- **THEN** recibe 10, 10 y 5 pedidos, sin repetir ni omitir ninguno, con `total` 25 y `totalPages` 3

#### Scenario: Sin resultados
- **WHEN** ningún pedido cumple los filtros
- **THEN** responde 200 con `orders` vacío, `total` 0 y `totalPages` 0

#### Scenario: Página posterior a la última
- **WHEN** se pide la página 9 y solo hay 3
- **THEN** responde 200 con `orders` vacío, `page` 9 y `totalPages` 3

### Requirement: Filtros del listado
`status` SHALL limitar el listado a un estado, y `q` a los clientes cuyo nombre contiene ese texto, sin distinguir mayúsculas. Los dos MUST poder combinarse, y el texto de `q` MUST buscarse literalmente.

#### Scenario: Estado y nombre combinados
- **WHEN** se consulta con `status=READY&q=sal`
- **THEN** solo aparecen los pedidos en `READY` cuyo cliente contiene «sal», «Sal» o «SAL»

#### Scenario: Símbolos en la búsqueda
- **WHEN** `q` es `%` o `_`
- **THEN** solo aparecen los clientes cuyo nombre contiene ese símbolo, y no todos

### Requirement: Parámetros inválidos del listado
Un parámetro ausente o inválido SHALL tomar su valor predeterminado, definido en un esquema compartido con la web: todos los estados, búsqueda vacía y página 1. MUST NOT producir un error ni afectar a los demás parámetros.

#### Scenario: Valores inválidos
- **WHEN** `status` es `OTRO` o está vacío, `q` aparece repetido, o `page` es `0`, `-1`, `2.5` o `abc`
- **THEN** responde 200 como si ese parámetro no se hubiera enviado

#### Scenario: Un parámetro inválido y otro válido
- **WHEN** se consulta con `status=OTRO&page=2`
- **THEN** responde la página 2 de todos los pedidos del taller
