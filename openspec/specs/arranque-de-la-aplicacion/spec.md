# arranque-de-la-aplicacion Specification

## Purpose

Permite que quien clona el repositorio use la aplicación completa con un solo comando y solo con Docker instalado, sin configurar nada y sin perder datos al reiniciar.

## Requirements

### Requirement: Arranque con un comando
`docker compose up`, ejecutado en un clon recién hecho, SHALL construir y levantar la base de datos, la API y la web. MUST NOT exigir Node.js, un `.env` ni otro paso previo. La aplicación queda en `http://localhost:8080`.

#### Scenario: Clon recién hecho
- **WHEN** se ejecuta el comando en un clon sin `.env`, sin `node_modules` y sin una base previa
- **THEN** los tres servicios quedan en marcha y `http://localhost:8080` muestra el login

#### Scenario: Primer uso
- **WHEN** se inicia sesión en `http://localhost:8080` con un taller de ejemplo
- **THEN** la sesión se mantiene al recargar, y el listado muestra los pedidos de ese taller

### Requirement: Orden de arranque
La API SHALL esperar a que la base acepte conexiones, y la web, a que la API responda. La API MUST NOT atender peticiones antes de terminar las migraciones y los datos de ejemplo. Si alguno de esos pasos falla, MUST terminar con error y la web no arranca.

#### Scenario: Base sin inicializar
- **WHEN** se arranca por primera vez y PostgreSQL todavía está creando la base
- **THEN** la API espera, y no termina por un error de conexión

#### Scenario: Migración fallida
- **WHEN** una migración no se puede aplicar
- **THEN** la API termina con un código distinto de 0, su registro muestra el motivo, y la web no arranca

### Requirement: Datos conservados al reiniciar
Cada arranque SHALL aplicar solo las migraciones pendientes y crear solo los datos de ejemplo que falten. MUST NOT duplicar ni modificar los talleres, pedidos y sesiones que ya existen.

#### Scenario: Reinicio con cambios
- **WHEN** se crea un pedido, se avanza otro de ejemplo y se ejecuta `docker compose down` y `docker compose up`
- **THEN** ambos siguen igual, con sus enlaces de seguimiento, no hay pedidos repetidos y la sesión sigue abierta

#### Scenario: Pedido de ejemplo eliminado
- **WHEN** se elimina un pedido de ejemplo y se reinicia la aplicación
- **THEN** el pedido de ejemplo se crea otra vez, y los demás no cambian

### Requirement: Direcciones de la web
La web SHALL responder con la aplicación en cualquiera de sus rutas, también al recargar o al abrir un enlace directo. Un archivo compilado que no existe MUST responder 404, y no la página.

#### Scenario: Recargar con filtros
- **WHEN** un taller con sesión recarga `/pedidos?status=CUTTING&page=1`
- **THEN** ve el listado con ese filtro, y no un 404

#### Scenario: Enlace de seguimiento
- **WHEN** alguien sin sesión abre un enlace copiado desde la ficha
- **THEN** ve la página de seguimiento de ese pedido

#### Scenario: Archivo inexistente
- **WHEN** se pide un archivo que no existe dentro de `/assets/`
- **THEN** la respuesta es 404

### Requirement: API bajo la misma dirección
Las peticiones a `/api/` en `http://localhost:8080` SHALL llegar a la API con su ruta, parámetros, encabezados y cookies intactos, y su respuesta MUST volver sin cambios, incluidos los errores.

#### Scenario: Error de la API
- **WHEN** se pide `/api/orders` sin sesión
- **THEN** la respuesta es el 401 en JSON de la API, y no una página

#### Scenario: Ruta con caracteres codificados
- **WHEN** se pide `/api/tracking/a%2Fb`
- **THEN** la API la recibe sin decodificar y responde su 404 en JSON para un enlace no válido

#### Scenario: API recreada
- **WHEN** el contenedor de la API se vuelve a crear con otra dirección interna mientras la web sigue en marcha
- **THEN** la web vuelve a comunicarse con ella sin reiniciarse

### Requirement: Fallo simulado disponible
Con este arranque, la ficha SHALL mostrar «Simular fallo del servidor» y la API MUST aceptar el fallo, sin configurar nada.

#### Scenario: Reversión visible
- **WHEN** se marca la casilla en la ficha de un pedido no entregado y se avanza su estado
- **THEN** el estado cambia, vuelve al anterior y aparece el aviso

### Requirement: Puertos publicados
El arranque SHALL publicar solo el 8080, para la web, y el 5432, para la base de datos. La API MUST NOT ser accesible desde fuera salvo a través de la web.

#### Scenario: Solo dos puertos
- **WHEN** los tres servicios están en marcha
- **THEN** solo publican el 8080 y el 5432, y el 3000 queda libre para `npm run dev`

### Requirement: Configuración local fuera de las imágenes
Las imágenes MUST NOT contener archivos `.env`, el historial de git ni dependencias o compilados de la computadora donde se construyen. Los valores de demostración SHALL estar señalados en `docker-compose.yml` como no aptos para producción.

#### Scenario: Construcción en una computadora de desarrollo
- **WHEN** se construye con `apps/api/.env`, `node_modules` y `dist` presentes
- **THEN** ninguno de ellos llega a las imágenes, y la aplicación usa los valores de `docker-compose.yml`

### Requirement: Desarrollo sin cambios
`docker compose up -d db`, `npm run dev`, `npm test` y `npm run test:e2e` SHALL funcionar con los mismos pasos, puertos y archivos que antes de este arranque.

#### Scenario: Solo la base
- **WHEN** se ejecuta `docker compose up -d db`
- **THEN** arranca solo la base, con los datos que ya tenía y en el puerto 5432

#### Scenario: Al mismo tiempo
- **WHEN** se ejecuta `npm run dev` o `npm run test:e2e` con la aplicación completa levantada
- **THEN** ambos funcionan, sin conflictos de puertos
