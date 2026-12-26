# Spec Delta

## MODIFIED Requirements

### Requirement: Inicio de sesión
`POST /api/auth/login` SHALL iniciar una sesión cuando el correo y la contraseña corresponden a un taller, y responder 200 con `id`, `email` y `workshopName`. La respuesta MUST NOT incluir la contraseña ni su hash.

#### Scenario: Credenciales correctas
- **WHEN** se envían el correo y la contraseña de un taller existente
- **THEN** responde 200 con exactamente `id`, `email` y `workshopName`, y entrega una cookie de sesión

#### Scenario: Correo con mayúsculas o espacios alrededor
- **WHEN** se envía el correo correcto con mayúsculas o con espacios al inicio o al final
- **THEN** el inicio de sesión es correcto

### Requirement: Taller de la sesión actual
`GET /api/auth/me` SHALL responder 200 con `id`, `email` y `workshopName` del taller que inició la sesión.

#### Scenario: Con sesión
- **WHEN** un cliente con sesión consulta `/api/auth/me`
- **THEN** responde 200 con los datos del mismo taller que inició la sesión

#### Scenario: Sesión conservada al reiniciar la API
- **WHEN** la API se reinicia después de un inicio de sesión
- **THEN** la misma cookie sigue identificando al taller
