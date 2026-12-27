# Tasks

Dos grupos; el segundo salió de la revisión. Al terminar cada uno, detenerse para que Desarrollador (taypedev) revise el diff y haga el commit. Todo servidor que se abra para comprobar se cierra, y se confirma que los puertos 3000 y 5173 quedaron libres.

## 1. Página de seguimiento

- [x] 1.1 Agregar `GET /api/tracking/:token` a `testing/server.ts`, sin exigir sesión: los cuatro campos del pedido con ese token, o 404 con «Este enlace no es válido». Verificar que las pruebas existentes siguen pasando
- [x] 1.2 Escribir en `ui/pages/tracking-page.test.tsx` las cinco pruebas de design.md, decisión 7: datos correctos, saldo cero, 404, error y reintento, y acceso sin sesión. Verificar que las cinco fallan porque la página no existe
- [x] 1.3 Implementar `fetchTracking` en `orders-api.ts` y `useTracking`, y exportar `isNotFound` de `use-order.ts` (decisión 2). Verificar que `typecheck` y `lint` pasan
- [x] 1.4 Mover `Datum` a `ui/molecules/datum.tsx` sin cambiarlo. Verificar que las pruebas de la ficha siguen pasando
- [x] 1.5 Implementar `TrackingSummary` y `TrackingPage`, con su `noindex`, y agregar la ruta en `app.tsx` fuera de `ProtectedPage` (decisiones 3 a 6). Verificar que pasan las cinco pruebas, y que las de datos correctos y acceso sin sesión fallan si por un momento la ruta se pone dentro de `ProtectedPage`
- [x] 1.6 Agregar los estilos de la lista de estados, primero para celular. Verificar en un navegador real, con la API y pedidos de la semilla: enlace copiado desde la ficha y abierto sin sesión, pedido pagado, enlace no válido, API apagada y «Reintentar» solo con teclado y foco visible, y 320 píxeles con una prenda de 100 caracteres sin espacios
- [x] 1.7 Verificar que `openspec validate web-seguimiento --strict` pasa y que `npm run build`, `typecheck`, `lint` y `test` terminan con código 0 desde la raíz en PowerShell. `npm test` necesita la base de datos por la API: `docker compose up -d db`

## 2. Volver a la pestaña

- [x] 2.1 Escribir en `tracking-page.test.tsx` las dos pruebas de volver a la pestaña y, en las que ya existen, el token con `%2F`, la región de carga que no cambia y «Reintentar», que sigue al volver a la pestaña (design.md, decisión 7). Verificar que la de la actualización fallida falla porque la página no consulta otra vez, y que la del pedido eliminado falla si por un momento se quita la `key`
- [x] 2.2 Agregar `refetchOnWindowFocus` a `useTracking` (decisión 2), y `aria-live` y `aria-atomic` a la lista de estados (decisión 5). Verificar que pasan las siete pruebas, y que la de la actualización fallida falla si falta cualquiera de los tres
- [x] 2.3 Verificar en un navegador real, con la API y la base de desarrollo, que tras una actualización fallida volver otra vez muestra el estado nuevo. Medir lo que Chrome entrega a los lectores de pantalla: un aviso por cambio de estado, y ninguno al abrir
- [x] 2.4 Verificar que `openspec validate web-seguimiento --strict` pasa y que `npm run build`, `npm run typecheck`, `npm run lint` y `npm test` terminan con código 0 en PowerShell, ejecutados desde la raíz y no por paquete

## Workflow follow-up

- Anotar en `docs/IA-LOG.md` las correcciones que haga Desarrollador (taypedev) durante el cambio.
- Antes de archivar, revisar la página con el agente `revisor-a11y` y el cambio con `revisor-nucleo`.
- Archivar el cambio cuando Desarrollador (taypedev) lo apruebe.
