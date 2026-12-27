# Spec Delta

## MODIFIED Requirements

### Requirement: Validación de los datos de inicio de sesión
La API SHALL validar el correo y la contraseña con el esquema compartido antes de comprobar las credenciales, y responder 400 con un mensaje en español por cada campo inválido, que MUST decir cómo corregirlo.

#### Scenario: Campos ausentes o vacíos
- **WHEN** se envía el inicio de sesión sin correo ni contraseña, o con ambos vacíos
- **THEN** responde 400 con «Ingresa tu correo» en `email` e «Ingresa tu contraseña» en `password`

#### Scenario: Correo con formato inválido
- **WHEN** se envía `email` con el valor `taller@` y una contraseña
- **THEN** responde 400 con «Ingresa un correo válido, como nombre@ejemplo.com» en `email` y sin mensaje en `password`
