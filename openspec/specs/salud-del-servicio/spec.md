# salud-del-servicio Specification

## Purpose

Permite comprobar que la API está en funcionamiento y que la web puede comunicarse con ella, usando un único contrato para la respuesta.

## Requirements

### Requirement: Consulta de salud de la API
La API SHALL responder a `GET /api/health` con código 200 y el cuerpo JSON `{ "status": "ok" }`, sin exigir autenticación.

#### Scenario: Servicio disponible
- **WHEN** un cliente sin sesión envía `GET /api/health`
- **THEN** recibe código 200, contenido JSON y exactamente el cuerpo `{ "status": "ok" }`

### Requirement: Contrato único de la respuesta de salud
La web SHALL validar la respuesta de salud con el mismo contrato que cumple la API, y MUST tratar como error cualquier respuesta que no lo cumpla.

#### Scenario: Respuesta con forma inesperada
- **WHEN** `/api/health` responde código 200 con un cuerpo distinto del contrato, por ejemplo `{ "status": "otro" }`
- **THEN** la página muestra el estado de error y no el de éxito

### Requirement: Estados visibles de la consulta
La página `/salud` SHALL abrirse sin sesión y mostrar en español un solo estado a la vez, carga, error o éxito, y MUST anunciar los cambios a las tecnologías de asistencia.

#### Scenario: Página sin sesión
- **WHEN** alguien sin sesión abre `/salud`
- **THEN** ve el estado del servicio, sin pasar por `/login`

#### Scenario: Consulta en curso
- **WHEN** la página se abre y la respuesta aún no llega
- **THEN** muestra un mensaje de carga

#### Scenario: Consulta exitosa
- **WHEN** la API responde código 200 con un cuerpo válido
- **THEN** la página reemplaza la carga por un mensaje que indica que el servicio funciona

#### Scenario: API apagada
- **WHEN** la página consulta la salud y la API no está en ejecución
- **THEN** la página reemplaza la carga por un mensaje de error comprensible, sin detalles técnicos

#### Scenario: Respuesta con código de error
- **WHEN** `/api/health` responde con un código distinto de 2xx
- **THEN** la página muestra el estado de error
