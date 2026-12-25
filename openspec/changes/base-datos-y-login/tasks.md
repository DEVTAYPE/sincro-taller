# Tasks

Al terminar cada grupo, detenerse para que Desarrollador (taypedev) revise el diff y haga el commit. Todo servidor que se abra para comprobar se cierra, y se confirma que el puerto quedó libre.

## 1. Base de datos y semilla

- [x] 1.1 Instalar en `apps/api` `prisma`, `@prisma/client` y `@prisma/adapter-pg` en `7.10.1` exacto, y `pg`, `bcryptjs` y `@types/pg`. Verificar que `npm install` termina sin conflictos y que `npx prisma --version` muestra 7.10.1
- [x] 1.2 Crear `apps/api/.env.example` con las cinco variables de design.md (decisión 7), cada una con su explicación, y cómo generar `SESSION_SECRET`. Verificar que los valores de ejemplo coinciden con `docker-compose.yml`. **Pausa:** Desarrollador (taypedev) crea `apps/api/.env` y levanta la base con `docker compose up -d db`
- [x] 1.3 Crear `prisma.config.ts` y `prisma/schema.prisma` con `Usuario`, `Pedido`, `Sesion` y `EstadoPedido`. Excluir `src/generado` de git y de ESLint, y ejecutar `prisma generate` en los scripts `dev`, `build`, `typecheck` y `test` de la API. Verificar que `npm run typecheck`, `lint` y `build` pasan tras borrar `src/generado` y sin `DATABASE_URL`
- [x] 1.4 Crear la migración inicial y el script raíz `db:migrar`, que aplica las pendientes. Verificar que crea las tres tablas en una base vacía, que repetirlo no cambia nada y que `prisma migrate diff` no encuentra diferencias
- [x] 1.5 Crear el módulo de conexión, que construye el `pg.Pool` y el cliente de Prisma, y la función que genera el token de seguimiento. Verificar que `typecheck` pasa y que la semilla de 1.6 los usa
- [x] 1.6 Crear la semilla y el script raíz `db:semilla`, con las credenciales de los dos talleres documentadas en `.env.example`. Verificar con consultas: 2 talleres, 25 pedidos, 5 por estado, los cinco estados en cada taller, ningún adelanto mayor que el total y 25 tokens distintos
- [x] 1.7 Verificar que la semilla es repetible: cambiar el estado de un pedido, ejecutarla otra vez y comprobar que siguen siendo 2 talleres y 25 pedidos, y que ese pedido conserva su estado y su token
- [x] 1.8 Verificar que `npm run build`, `typecheck`, `lint` y `test` terminan con código 0 desde la raíz en PowerShell

## 2. Login y sesión

- [x] 2.1 Instalar `express-session`, `connect-pg-simple` y sus tipos en `apps/api`. Verificar que `npm install` termina sin conflictos
- [x] 2.2 Agregar a `packages/schemas` `loginSchema`, el contrato del usuario de la sesión y el de la respuesta de error, con sus tipos inferidos. Verificar los mensajes de campo ausente, vacío y correo inválido, y la normalización del correo
- [x] 2.3 Escribir la prueba de datos inválidos en `POST /api/auth/login`, sin base de datos: campos ausentes, vacíos y correo inválido, comparando con los mensajes de `loginSchema`. Verificar que falla porque la ruta aún no existe
- [x] 2.4 Implementar `ErrorHttp`, `validar(esquema)`, `requiereAuth`, la respuesta 404 y `manejoErrores`. Verificar que `typecheck` pasa y, con la app en ejecución, que una ruta inexistente y un JSON mal formado responden 404 y 400 con el formato único
- [x] 2.5 Implementar la lectura de la configuración y hacer que `crearApp` reciba Prisma, el almacén de sesiones y la configuración de la cookie, con `/api/salud` antes de la sesión. Actualizar la prueba de salud. Verificar que esa prueba pasa sin base de datos y que el servidor no arranca, con un mensaje claro, si falta `SESSION_SECRET`
- [x] 2.6 Implementar `POST /api/auth/login`, `POST /api/auth/logout` y `GET /api/auth/me`. Verificar que la prueba de 2.3 pasa
- [x] 2.7 Verificar con peticiones reales y un taller de la semilla: login, `/me`, `/me` tras reiniciar la API, logout y `/me` de nuevo. Comprobar los atributos de la cookie, que con `COOKIE_SECURE=true` no se entrega por HTTP, y que con la base detenida el login responde 500 sin detalles y `/api/salud` responde 200
- [x] 2.8 Verificar que `npm run build`, `typecheck`, `lint` y `test` terminan con código 0 desde la raíz en PowerShell

## 3. Pruebas

- [ ] 3.1 Crear la preparación global de Vitest: comprobar `DATABASE_URL_TEST`, aplicar las migraciones y vaciar las tablas entre casos. Verificar que crea la base si no existe, y que aborta con un mensaje claro si la variable falta, si el nombre no termina en `_test`, si es la base de desarrollo o si PostgreSQL está apagado
- [ ] 3.2 Probar el login correcto: 200 con el cuerpo exacto y conforme al contrato, atributos de la cookie, correo con mayúsculas y espacios, `/me` con esa cookie, y cookie nueva con la anterior inválida al iniciar otra vez. Verificar que las pruebas pasan
- [ ] 3.3 Probar las credenciales incorrectas: contraseña errónea y correo inexistente devuelven el mismo 401 y el mismo cuerpo, sin cookie. Verificar que las pruebas pasan
- [ ] 3.4 Probar `/me` sin sesión y con un taller eliminado, y el logout con y sin sesión, comprobando que la cookie anterior deja de servir. Verificar que las pruebas pasan
- [ ] 3.5 Probar el formato único: ruta inexistente, JSON mal formado y error interno sin detalles técnicos. Verificar que las pruebas pasan
- [ ] 3.6 Probar la semilla en la base de pruebas: conteos por estado y taller, segunda ejecución sin duplicados ni cambios, y login con las credenciales documentadas. Verificar que las pruebas pasan
- [ ] 3.7 Comprobación final desde una instalación limpia: `npm ci`, `build`, `typecheck`, `lint` y `test` terminan con código 0 en PowerShell. Verificar además que la base de desarrollo conserva sus datos después de las pruebas y que el puerto 3000 quedó libre
