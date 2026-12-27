# pruebas-de-punta-a-punta Specification

## Purpose

Permite comprobar con un solo comando que la web, la API y la base de datos funcionan juntas en un navegador real, sin poner en riesgo los datos de desarrollo.

## Requirements

### Requirement: Ejecución con un comando
`npm run test:e2e`, ejecutado desde la raíz en PowerShell, SHALL preparar la base, levantar la API y la web, ejecutar todas las pruebas y terminar con código 0 solo si todas pasan. Al terminar, MUST NOT dejar procesos ni puertos abiertos, tampoco si una prueba falla.

#### Scenario: Todo pasa
- **WHEN** se ejecuta el comando con PostgreSQL encendido
- **THEN** pasan las cuatro pruebas, termina con código 0 y los puertos que usó quedan libres

#### Scenario: Una prueba falla
- **WHEN** una prueba no se cumple
- **THEN** el comando termina con un código distinto de 0, y los puertos quedan libres

#### Scenario: Desarrollo en marcha
- **WHEN** se ejecuta el comando mientras `npm run dev` está abierto
- **THEN** las pruebas usan sus propios servidores, y los de desarrollo siguen funcionando

### Requirement: Fallos de arranque comprensibles
Si la preparación no puede completarse, el comando SHALL terminar con un código distinto de 0 sin ejecutar ninguna prueba. Si PostgreSQL no responde o falta su dirección, MUST explicar en español cómo corregirlo, sin mostrar la contraseña de la base.

#### Scenario: PostgreSQL apagado
- **WHEN** se ejecuta el comando con la base apagada
- **THEN** no se ejecuta ninguna prueba, y el mensaje indica `docker compose up -d db`

#### Scenario: Puerto ocupado
- **WHEN** otro programa ya responde en uno de los puertos de las pruebas
- **THEN** el comando termina con un error que nombra la dirección, y MUST NOT usar ese servidor

### Requirement: Base de datos exclusiva
Las pruebas SHALL usar una base propia en el servidor de desarrollo, creada desde cero en cada ejecución con las migraciones y los datos de ejemplo. MUST NOT conectarse a la base de desarrollo ni a la de `npm test`, ni modificarlas.

#### Scenario: Datos de desarrollo intactos
- **WHEN** se ejecuta el comando con pedidos en la base de desarrollo
- **THEN** sus talleres, pedidos y sesiones son los mismos antes y después

#### Scenario: Ejecuciones seguidas
- **WHEN** se ejecuta el comando dos veces seguidas
- **THEN** la segunda empieza solo con los datos de ejemplo, y obtiene el mismo resultado

### Requirement: Flujos comprobados
Las pruebas SHALL recorrer en Chromium, con configuración regional `es-PE`, los cuatro flujos de los escenarios contra la web, la API y la base reales, sin respuestas simuladas. Cada una MUST poder ejecutarse sola y en cualquier orden.

#### Scenario: Flujo principal
- **WHEN** un taller inicia sesión, crea un pedido, avanza su estado desde la ficha, lo encuentra con la búsqueda y el filtro, y un visitante sin sesión abre el enlace copiado
- **THEN** la ficha muestra los datos escritos, el listado muestra solo ese pedido con el estado nuevo, y el seguimiento muestra prenda, estado, entrega y saldo

#### Scenario: Solo con teclado
- **WHEN** se inicia sesión, se crea un pedido y se avanza su estado usando únicamente teclas
- **THEN** el cambio queda guardado, y cada control que se usa muestra el marco de foco al llegar a él

#### Scenario: Fallo simulado
- **WHEN** se marca «Simular fallo del servidor» y se avanza un pedido en «Pendiente»
- **THEN** se ve «En corte» antes de la respuesta, después vuelve «Pendiente» con el aviso y, al recargar, sigue «Pendiente»

#### Scenario: Filtros en la URL
- **WHEN** alguien sin sesión abre `/pedidos?status=PENDING&q=sal`, inicia sesión, elige «Todos», completa la búsqueda a «salud» y pulsa «Atrás» una vez
- **THEN** vuelve a la dirección del enlace, con «Pendiente» marcado, «sal» en el campo y los mismos resultados

### Requirement: Registro de un fallo
Cada prueba que falla SHALL guardar un trace que permite revisar sus pasos, y el comando MUST mostrar dónde quedó y cómo abrirlo. El trace MUST NOT subirse a git.

#### Scenario: Prueba fallida
- **WHEN** una prueba falla
- **THEN** existe su trace, la consola muestra el comando para abrirlo, y `git status` no lo lista

#### Scenario: Prueba correcta
- **WHEN** todas las pruebas pasan
- **THEN** no queda ningún trace
