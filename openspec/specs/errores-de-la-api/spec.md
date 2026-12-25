# errores-de-la-api Specification

## Purpose

Da a todos los errores de la API una misma forma, para que la web los muestre junto al campo o como aviso sin tratar cada ruta por separado.

## Requirements

### Requirement: Formato único de error
Toda respuesta de error de la API SHALL ser JSON con `mensaje`, un texto en español, y `errores`, un objeto de campo a mensaje. Si el error no corresponde a ningún campo, `errores` MUST ser un objeto vacío.

#### Scenario: Error sin campos
- **WHEN** una petición sin sesión consulta una ruta privada
- **THEN** el cuerpo es `{ "mensaje": "Debes iniciar sesión", "errores": {} }`

#### Scenario: Ruta inexistente
- **WHEN** se consulta una ruta de `/api` que no existe
- **THEN** responde 404 con el formato único y no con una página HTML

### Requirement: Errores de validación por campo
Los datos inválidos SHALL producir código 400, el mensaje general «Revisa los datos ingresados» y un solo mensaje por campo inválido, idéntico al que define el esquema compartido.

#### Scenario: Varios campos inválidos
- **WHEN** una petición tiene dos campos inválidos
- **THEN** `errores` contiene exactamente esos dos campos, cada uno con el mensaje del esquema

#### Scenario: Cuerpo que no es JSON válido
- **WHEN** el cuerpo de la petición está mal formado
- **THEN** responde 400 con el formato único y `errores` vacío

### Requirement: Errores internos sin detalles
Un fallo inesperado SHALL producir código 500 con un mensaje genérico en español. La respuesta MUST NOT revelar detalles técnicos, y el detalle MUST quedar en el registro del servidor.

#### Scenario: Base de datos no disponible
- **WHEN** se inicia sesión con datos válidos y la base de datos no responde
- **THEN** responde 500 con un mensaje genérico, sin trazas, consultas ni datos de conexión
