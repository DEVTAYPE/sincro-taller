# Spec Delta

## MODIFIED Requirements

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
