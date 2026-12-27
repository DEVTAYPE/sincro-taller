# Spec Delta

## MODIFIED Requirements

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
