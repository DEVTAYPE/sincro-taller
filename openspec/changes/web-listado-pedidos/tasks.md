# Tasks

Al terminar cada grupo, detenerse para que Desarrollador (taypedev) revise el diff y haga el commit. Todo servidor que se abra para comprobar se cierra, y se confirma que los puertos 3000 y 5173 quedaron libres.

En cada grupo las pruebas se escriben primero, y se comprueba que fallan por lo que falta y no por un error de la propia prueba. Las de la web no necesitan base de datos; `npm test` desde la raíz sí, por la API: `docker compose up -d db`.

## 1. Base y login

- [x] 1.1 Agregar a `apps/web` `react-router`, `vitest` (la misma versión que la API), `jsdom`, `msw`, `@testing-library/react`, `@testing-library/dom` y `@testing-library/user-event`, y subir `engines.node` de la raíz a `>=22.22.2`, ya aprobado por Desarrollador (taypedev). Verificar que `npm install` termina sin conflictos y que `package.json` no gana ninguna otra dependencia
- [x] 1.2 Configurar Vitest en `vite.config.ts` con jsdom, el script `test` y `testing/setup.ts`, `server.ts` y `render-app.tsx` (design.md, decisión 14). Separar `app.tsx` de `main.tsx`. Escribir las pruebas de `/salud` con los escenarios de `salud-del-servicio`. Verificar que `npm test` desde la raíz las ejecuta y que fallan porque la ruta no existe
- [x] 1.3 Implementar `api-client.ts` con su prueba, escrita antes: error con formato único, error sin ese formato, 2xx que no cumple el contrato, sin conexión y cancelación (decisión 4). Pasar `health-api.ts` a `request`. Verificar que pasan las pruebas y que ningún mensaje queda en inglés
- [x] 1.4 Crear las rutas de la decisión 3, `createQueryClient`, `ErrorPage` y `HealthPage` en `/salud`. Verificar que pasan las pruebas de 1.2 y una de dirección inexistente
- [x] 1.5 Escribir las pruebas del login: campos vacíos, correo inválido, corrección, 401, sin conexión, envío repetido y uso solo con teclado. Comparar los mensajes con su texto literal, y comprobar la asociación con el campo, el foco y que con datos inválidos no hay petición. Verificar que fallan porque la página no existe
- [x] 1.6 Escribir las pruebas de la sesión: ruta protegida sin sesión, carga, fallo con reintento, regreso con parámetros, destino externo en el enlace, `/login` con sesión, «Atrás» después de entrar y foco en el título. Usar `/pedidos` con una página provisional que solo muestra su título. Verificar que fallan porque la protección no existe
- [x] 1.7 Escribir las pruebas del cierre de sesión: cierre correcto sin ruta guardada, caché vacía y fallo con aviso. Verificar que fallan porque el botón no existe
- [x] 1.8 Implementar `field-errors.ts` y `return-path.ts` en `domain/`, `auth-api.ts`, `useSession`, `useLogin` y `useLogout` (decisiones 5 a 7). Verificar que `typecheck` y `lint` pasan
- [x] 1.9 Implementar los átomos, `FormField`, `Loading`, `ErrorState`, `LoginForm`, `AppHeader`, `PageLayout`, `LoginPage` y `ProtectedPage` (decisiones 8 y 12). Verificar que pasan las pruebas de 1.5 a 1.7
- [x] 1.10 Escribir `styles.css` con las variables y los estilos de estas páginas (decisión 13). Verificar en un navegador real, con la API y un taller de la semilla: login y cierre solo con teclado, foco visible, contraste y 320 píxeles sin desplazamiento horizontal
- [x] 1.11 Actualizar «Capas de la web» en `CLAUDE.md`: qué queda en la raíz (`main.tsx`, `app.tsx`, `styles.css`) y que las ayudas de prueba van en `testing/`. Verificar que coincide con los archivos creados
- [x] 1.12 Verificar que `npm run build`, `typecheck`, `lint` y `test` terminan con código 0 desde la raíz en PowerShell

## 2. Listado y URL

- [x] 2.1 Escribir las pruebas de `domain/`: `readOrderQuery` (válidos, ausentes, inválidos, repetidos y uno inválido junto a otro válido), `toSearchParams` sin valores predeterminados, textos de los cinco estados, dinero, fecha con el proceso en Lima y en Kiritimati, y cada fila de la tabla de la decisión 10. Verificar que fallan porque las funciones no existen
- [x] 2.2 Implementar `order-query.ts`, `order-status.ts`, `format.ts` y `order-list-view.ts`. Verificar que pasan las pruebas de 2.1
- [x] 2.3 Escribir las pruebas del listado: datos visibles de un pedido, enlace con filtros, parámetros inválidos, carga, error con «Reintentar» y los mismos filtros, respuesta que no cumple el contrato, «Aún no hay pedidos», «Ningún pedido coincide con estos filtros», quitar filtros sin mostrar un vacío falso y página fuera de rango. Verificar que fallan porque el listado no existe
- [x] 2.4 Escribir las pruebas de navegación: cambiar de estado y de página crea historial, el estado vuelve a la página 1 y conserva `q`, primera y última página, «Atrás» y «Adelante» con sus resultados y filtro marcado, y foco en el título de los resultados después de paginar y de reintentar. Verificar que fallan porque los controles no existen
- [x] 2.5 Escribir las pruebas de sesión que necesitan datos: un 401 del listado lleva a `/login` y al entrar vuelve al filtro elegido, y un segundo taller no ve pedidos del primero, tanto si cerró sesión como si venció. Verificar que fallan porque el listado no pide datos
- [x] 2.6 Implementar `orders-api.ts` y `useSearchOrders` con la clave completa y `keepPreviousData`, sin `signal` todavía: llega con su prueba en el grupo 3. Verificar que `typecheck` y `lint` pasan
- [x] 2.7 Implementar `EmptyState`, `StatusFilter`, `Pagination`, `OrderList` y `OrdersPage`, con la región de avisos permanente (decisiones 9 a 12). Verificar que pasan las pruebas de 2.3 a 2.5, y que la del segundo taller falla si por un momento se quita la limpieza de `useLogin`
- [x] 2.8 Agregar los estilos del listado. Verificar en un navegador real con Taller Rosa: los 15 pedidos en dos páginas, filtros, recarga, enlace en otra pestaña, «Atrás», API apagada con «Reintentar», teclado, 320 píxeles y pantalla ancha
- [x] 2.9 Verificar que `npm run build`, `typecheck`, `lint` y `test` terminan con código 0 desde la raíz en PowerShell

## 3. Búsqueda

- [x] 3.1 Escribir primero la prueba de desorden: MSW retiene la respuesta de «salu» y la libera después de mostrar la de «salud»; en pantalla quedan solo los resultados de «salud». Verificar que falla porque el campo no existe
- [x] 3.2 Escribir la prueba de cancelación: al escribir otra letra, MSW ve cancelada la petición anterior y no aparece ningún error. Verificar que falla porque el campo no existe
- [x] 3.3 Escribir las pruebas del campo: cada letra cambia `q` sin crear historial, vuelve a la página 1 y conserva el estado; borrar quita `q`; «Salud Paredes» conserva el espacio; dos letras en medio de una palabra quedan juntas; el foco sigue en el campo y se anuncia el total. Agregar «Atrás» con el recorrido completo de la especificación, que restaura el campo. Verificar que fallan porque el campo no existe
- [x] 3.4 Implementar `OrderSearch` con `replace` y `flushSync` (decisión 9). Verificar que pasan 3.1 y 3.3, que 3.2 sigue fallando por la cancelación, y que la de las dos letras falla si por un momento se quita `flushSync`
- [x] 3.5 Pasar el `signal` de TanStack Query a `fetch` en `useSearchOrders` y `useSession`. Verificar que pasa 3.2, y que 3.1 falla si por un momento `q` sale de la `queryKey`
- [x] 3.6 Agregar los estilos del campo. Verificar en un navegador real con la red lenta de las herramientas de desarrollo: escribir «salud» rápido, peticiones canceladas en el panel de red, corregir en medio del texto, «Atrás» y uso completo con teclado
- [x] 3.7 Revisar las pantallas con el agente `revisor-a11y` y corregir lo que corresponda a este cambio. Verificar que no queda ningún hallazgo sin corregir o sin explicar en el resumen
- [x] 3.8 Comprobación final desde una instalación limpia: `npm ci`, `build`, `typecheck`, `lint` y `test` terminan con código 0 en PowerShell. Verificar que en `apps/web` no hay `any`, `@ts-ignore` ni un `useEffect` que pida datos, que la base de desarrollo conserva sus datos y que los puertos 3000 y 5173 quedaron libres

## 4. Espera al escribir

Pedido por Desarrollador (taypedev) al probar el grupo 3: escribir «jorge» rápido hacía 5 peticiones.

- [x] 4.1 Escribir primero las pruebas: al escribir «jorge» seguido la API recibe una sola petición, y elegir un estado no espera. Verificar que la primera falla porque se pide por cada letra
- [x] 4.2 Esperar 300 ms en `useSearchOrders` cuando cambia el texto (decisión 10). Verificar que pasan todas las pruebas, y que las nuevas fallan si por un momento se quita la espera o se aplica a todo
- [x] 4.3 Verificar en un navegador real que «jorge» escrito rápido hace una sola petición, y que `build`, `typecheck`, `lint` y `test` terminan con código 0
- [x] 4.4 Corregir lo que encontró `revisor-nucleo`: la espera se comparaba con el último texto pedido y no con el anterior. Escribir primero las pruebas de corregir una letra sin pausas y de elegir un estado durante la pausa, y sumar la de cambiar de página. Verificar que las dos primeras fallan antes del arreglo, y que `build`, `typecheck`, `lint` y `test` terminan con código 0
- [x] 4.5 Aplicar lo aprobado por Desarrollador (taypedev) después de la revisión: ocultar la paginación mientras la lista se actualiza, con su prueba escrita antes; anotar en `design.md` el riesgo del foco, y corregir los textos de la búsqueda en los diagramas 1 y 3. Verificar que los diagramas siguen siendo JSON válido, y que `build`, `typecheck`, `lint` y `test` terminan con código 0

## Workflow follow-up

- Antes de archivar, revisar el cambio con el agente `revisor-nucleo`.
- Archivar el cambio cuando Desarrollador (taypedev) lo apruebe.
