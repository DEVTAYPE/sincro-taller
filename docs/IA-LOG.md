# Registro de correcciones a la IA

Correcciones de Desarrollador (taypedev) al trabajo hecho con IA: qué había, qué pidió cambiar
y dónde quedó la regla. Las nuevas se agregan al final.

## 2026-12-25 — Nombres y capas

Originan el cambio de OpenSpec `refactorizacion-mejora-estandar`.

| Qué había hecho la IA | Corrección | Dónde queda |
| --- | --- | --- |
| Archivos en camelCase y PascalCase, como `crearAppConBase.ts` y `PaginaSalud.tsx` | En minúsculas y separados por guiones | `CLAUDE.md`, «Idioma y nombres» |
| Archivos, carpetas, funciones, variables e interfaces en español, como `rutas/` y `crearApp` | Todo lo que es programación va en inglés, excepto los mensajes para el usuario | `CLAUDE.md`, «Idioma y nombres» y «Glosario» |
| API sin capas: `rutas/auth.ts` reunía HTTP, consultas, bcrypt y reglas en una función | Carpetas para controladores, servicios y aplicación, parecido a una arquitectura hexagonal | `CLAUDE.md`, «Capas de la API» |
| Web sin estructura: sus archivos estaban sueltos en `src/` | Atomic Design y una arquitectura hexagonal simplificada | `CLAUDE.md`, «Capas de la web» |
| Al planear el cambio, la IA dejó como pregunta el contrato HTTP y la base de datos, y los diagramas con los nombres anteriores | También en inglés: el modelo de datos y su diagrama, tablas, estados, encabezados como `X-Simular-Fallo`, respuestas y scripts de npm. El plan lo extendió a los otros dos diagramas, que citan los mismos nombres | `CLAUDE.md`, «Idioma y nombres» |
| Para pasar la base a inglés, la IA propuso una migración que renombrara tablas y columnas sin perder datos | Borrar el volumen y empezar de cero: todos los datos son de prueba. Así una sola migración describe el modelo | `apps/api/prisma/migrations/`, con `init` como única migración |
| La IA recomendó que ESLint prohibiera también en la web los imports en sentido contrario entre `domain`, `application` e `infrastructure`, como en la API | En el frontend hay que ser un poco permisivo: solo se protege `ui` | `CLAUDE.md`, «Capas de la web» |

## 2026-12-26 — Búsqueda

Origina el grupo 4 del cambio de OpenSpec `web-listado-pedidos`.

| Qué había hecho la IA | Corrección | Dónde queda |
| --- | --- | --- |
| Una petición por cada letra de la búsqueda. Las reemplazadas se cancelaban, pero igual salían: escribir «jorge» rápido hacía 5. El plan dejaba la espera para «si la API lo notara» | Al escribir rápido no se debe pedir por cada letra: hace falta un debounce | `listado-de-pedidos`, «Búsqueda por cliente», y `useSearchOrders`, que espera 300 ms |

## 2026-12-26 — Accesibilidad

Origina el grupo 3 del cambio de OpenSpec `web-formulario-pedido`.

| Qué había hecho la IA | Corrección | Dónde queda |
| --- | --- | --- |
| Todas las páginas se llamaban «Sincro Taller» en la pestaña. La IA lo encontró al revisar el grupo 2, pero lo dejó igual porque venía de un cambio anterior | Se corrige aunque venga de antes: la pestaña lleva también el nombre de la página | `acceso-web`, «Título de la pestaña», y `tabTitle` en `PageLayout` |
| Mensajes que no decían cómo corregir: a `12,000.00`, que es como lo escribe la ficha, respondían «Ingresa el total en soles, con máximo 2 decimales». La IA lo informó y no lo cambió | Corregir los mensajes | `packages/schemas`, y la decisión 16 del diseño |
| Tres mejoras que la IA propuso sin aplicarlas: errores que se anunciaban dos veces, errores que solo se distinguían por el rojo y un subrayado de foco que casi no se veía | Aplicarlas en el mismo cambio | `FormField`, `styles.css` y la decisión 17 del diseño |

## 2026-12-27 — Arranque con Docker

Los encontró el agente `revisor-nucleo` al revisar el cambio de OpenSpec `arranque-con-docker`, y Desarrollador (taypedev) pidió aplicarlos antes de archivarlo.

| Qué había hecho la IA | Corrección | Dónde queda |
| --- | --- | --- |
| El 8080 y el 5432 se abrían a toda la red, con contraseñas públicas. El 5432 ya estaba así | Publicarlos solo en `127.0.0.1`, aunque la aplicación ya no se pueda abrir desde otro equipo | `docker-compose.yml`, y la decisión 6 del diseño |
| La base tenía unos 50 segundos para quedar lista: en un equipo lento, el primer arranque se cancelaría | Darle 60 segundos antes de que cuenten los fallos | `start_period` de `db` en `docker-compose.yml`, y la decisión 4 del diseño |
| `nginx.conf` tenía dos líneas que el diseño no explicaba: `valid=5s` y `client_max_body_size 0` | Explicarlas: sin la primera, la web podría tardar 10 minutos en encontrar una API recreada | La decisión 5 del diseño |
| Un comentario decía que, en UTC, la semilla «adelantaría» las entregas, y se podía entender al revés | Decir que quedarían un día después | `docker-compose.yml`, y la decisión 6 del diseño |
