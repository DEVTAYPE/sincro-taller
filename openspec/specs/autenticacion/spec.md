# autenticacion Specification

## Purpose

Identifica al taller que usa la aplicación mediante una sesión, para que las rutas privadas sepan de quién son los datos que muestran.

## Requirements

### Requirement: Inicio de sesión
`POST /api/auth/login` SHALL iniciar una sesión cuando el correo y la contraseña corresponden a un taller, y responder 200 con `id`, `email` y `workshopName`. La respuesta MUST NOT incluir la contraseña ni su hash.

#### Scenario: Credenciales correctas
- **WHEN** se envían el correo y la contraseña de un taller existente
- **THEN** responde 200 con exactamente `id`, `email` y `workshopName`, y entrega una cookie de sesión

#### Scenario: Correo con mayúsculas o espacios alrededor
- **WHEN** se envía el correo correcto con mayúsculas o con espacios al inicio o al final
- **THEN** el inicio de sesión es correcto

### Requirement: Credenciales incorrectas indistinguibles
La API SHALL responder lo mismo si el correo no existe y si la contraseña es incorrecta: código 401 y el mensaje «Correo o contraseña incorrectos». MUST NOT iniciar una sesión.

#### Scenario: Contraseña incorrecta
- **WHEN** se envía un correo existente con otra contraseña
- **THEN** responde 401 con «Correo o contraseña incorrectos», sin cookie de sesión

#### Scenario: Correo inexistente
- **WHEN** se envía un correo que no pertenece a ningún taller
- **THEN** la respuesta tiene el mismo código y el mismo cuerpo que con la contraseña incorrecta

### Requirement: Validación de los datos de inicio de sesión
La API SHALL validar el correo y la contraseña con el esquema compartido antes de comprobar las credenciales, y responder 400 con un mensaje en español por cada campo inválido, que MUST decir cómo corregirlo.

#### Scenario: Campos ausentes o vacíos
- **WHEN** se envía el inicio de sesión sin correo ni contraseña, o con ambos vacíos
- **THEN** responde 400 con «Ingresa tu correo» en `email` e «Ingresa tu contraseña» en `password`

#### Scenario: Correo con formato inválido
- **WHEN** se envía `email` con el valor `taller@` y una contraseña
- **THEN** responde 400 con «Ingresa un correo válido, como nombre@ejemplo.com» en `email` y sin mensaje en `password`

### Requirement: Cookie de sesión protegida
La cookie de sesión SHALL ser `HttpOnly` y `SameSite=Lax` y durar 7 días. El atributo `Secure` MUST poder activarse por entorno.

#### Scenario: Atributos de la cookie
- **WHEN** el inicio de sesión es correcto con `Secure` desactivado
- **THEN** la cookie incluye `HttpOnly` y `SameSite=Lax` y no incluye `Secure`

### Requirement: Identificador de sesión nuevo al iniciar
La API SHALL emitir un identificador de sesión nuevo en cada inicio de sesión correcto, y el identificador anterior MUST dejar de ser válido.

#### Scenario: Inicio de sesión con una sesión previa
- **WHEN** un cliente con sesión vuelve a iniciar sesión correctamente
- **THEN** recibe una cookie distinta, y `GET /api/auth/me` con la cookie anterior responde 401

### Requirement: Taller de la sesión actual
`GET /api/auth/me` SHALL responder 200 con `id`, `email` y `workshopName` del taller que inició la sesión.

#### Scenario: Con sesión
- **WHEN** un cliente con sesión consulta `/api/auth/me`
- **THEN** responde 200 con los datos del mismo taller que inició la sesión

#### Scenario: Sesión conservada al reiniciar la API
- **WHEN** la API se reinicia después de un inicio de sesión
- **THEN** la misma cookie sigue identificando al taller

### Requirement: Rutas privadas
Toda ruta que exige sesión SHALL responder 401 con el mensaje «Debes iniciar sesión» si la petición no tiene una sesión válida.

#### Scenario: Sin sesión
- **WHEN** un cliente sin cookie consulta `/api/auth/me`
- **THEN** responde 401 con «Debes iniciar sesión»

#### Scenario: Taller eliminado
- **WHEN** la sesión pertenece a un taller que ya no existe
- **THEN** `/api/auth/me` responde 401 con «Debes iniciar sesión»

### Requirement: Cierre de sesión
`POST /api/auth/logout` SHALL eliminar la sesión en el servidor, borrar la cookie y responder 204. Sin sesión MUST responder también 204.

#### Scenario: Cierre con sesión
- **WHEN** un cliente con sesión la cierra
- **THEN** responde 204, y `GET /api/auth/me` con la cookie anterior responde 401

#### Scenario: Cierre sin sesión
- **WHEN** un cliente sin sesión solicita cerrarla
- **THEN** responde 204
