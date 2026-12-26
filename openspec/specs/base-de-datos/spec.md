# base-de-datos Specification

## Purpose

Permite crear la base de datos desde cero de forma reproducible y cargar datos de ejemplo con los que probar la aplicación.

## Requirements

### Requirement: Tablas creadas solo con migraciones
Las migraciones versionadas SHALL crear todas las tablas que usa la aplicación, incluida la de sesiones. La aplicación MUST NOT crear ni modificar tablas al ejecutarse.

#### Scenario: Base de datos vacía
- **WHEN** se aplican las migraciones sobre una base sin tablas
- **THEN** existen las tablas de usuarios, pedidos y sesiones, y el esquema declarado no presenta diferencias con la base

#### Scenario: Migraciones ya aplicadas
- **WHEN** se aplican las migraciones por segunda vez
- **THEN** el comando termina sin error y no cambia la base

### Requirement: Datos de ejemplo
La semilla SHALL crear dos talleres con credenciales documentadas y 25 pedidos. Cada taller MUST tener pedidos en los cinco estados: `PENDING`, `CUTTING`, `FITTING`, `READY` y `DELIVERED`.

#### Scenario: Primera carga
- **WHEN** se ejecuta la semilla sobre una base recién migrada
- **THEN** hay 2 talleres y 25 pedidos, 5 en cada estado, y cada taller tiene al menos uno en cada estado

#### Scenario: Credenciales utilizables
- **WHEN** se inicia sesión con las credenciales documentadas de cualquiera de los dos talleres
- **THEN** el inicio de sesión es correcto

#### Scenario: Importes coherentes
- **WHEN** se revisan los pedidos de ejemplo
- **THEN** los importes son enteros en céntimos y ningún adelanto supera el total

### Requirement: Semilla repetible
Ejecutar la semilla varias veces SHALL dejar una sola copia de los datos de ejemplo, y MUST NOT borrar ni sobrescribir datos existentes.

#### Scenario: Segunda ejecución
- **WHEN** se ejecuta la semilla dos veces seguidas
- **THEN** sigue habiendo 2 talleres y 25 pedidos

#### Scenario: Pedido de ejemplo modificado
- **WHEN** un pedido de ejemplo cambió de estado y se vuelve a ejecutar la semilla
- **THEN** el pedido conserva el estado modificado y su enlace de seguimiento

### Requirement: Token de seguimiento impredecible
Cada pedido SHALL tener un token de seguimiento único y aleatorio, que MUST NOT derivarse del identificador ni de otros datos del pedido.

#### Scenario: Tokens de la semilla
- **WHEN** se ejecuta la semilla en dos bases vacías distintas
- **THEN** los 25 tokens de cada base son distintos entre sí y ninguno coincide con los de la otra base
