# Design

## Context

Motivación en proposal.md; comportamiento en `specs/`. Condicionan el diseño:

- Las capas de la web y el glosario ya están en `CLAUDE.md`. `ui` no importa `infrastructure`; `atoms`, `molecules` y `templates` solo reciben props.
- `apps/web` tiene una sola página, sin rutas, estilos ni pruebas. `health-api.ts` ya comprueba la respuesta con el esquema compartido.
- `orderQuerySchema` nunca falla: cada parámetro inválido vuelve a su valor predeterminado. Además recorta los espacios de `q`.
- Una página posterior a la última responde vacía con su `totalPages`. Todo error de la API trae `message` en español.
- Los diagramas 1 y 3 fijan `useSearchOrders`, «replace, sin historial» para la búsqueda y «push» para estado y página.

Antes de escribir este plan se probaron, fuera del repositorio, los puntos dudosos con React 19.3.1, React Router 8.5.5, TanStack Query 5.108, MSW 3.0.13, jsdom 31.3.0 y Vitest 5.1.2:

| Duda | Resultado |
| --- | --- |
| ¿Puede el campo de búsqueda tomar su valor directamente de la URL? | Solo con `flushSync: true`. Sin él, escribir «XY» en medio de «salud» dio `saXludY`; con él, `saXYlud` |
| ¿Qué evita ver una respuesta vieja? | La `queryKey`. Con la clave completa y sin `signal` también se ve «salud»; con `q` fuera de la clave, no. El `signal` solo cancela la petición |
| ¿Funcionan juntos jsdom, `AbortSignal`, MSW y las URL relativas? | Sí, sin ajustes. MSW ve la cancelación en `request.signal` |
| ¿Limpiar la caché al cerrar sesión deja rastros? | `clear()` y navegar a `/login` no guarda la ruta anterior. Vaciar solo la sesión sí la guarda: `/pedidos?q=sal` |
| ¿Qué pasa con el foco al pulsar «Reintentar»? | El botón desaparece y el foco cae en `body` |
| ¿Falla la API con una página enorme en la URL? | No. Con `page=9007199254740991` la consulta responde vacía |

## Goals / Non-Goals

**Goals:**

- Que ningún componente guarde una copia de los filtros: sin copia, no hay nada que sincronizar.
- Que los cambios siguientes (ficha, formulario, seguimiento) reutilicen el cliente HTTP, la sesión, los estados comunes y las ayudas de prueba.

**Non-Goals:**

- Modo oscuro, animaciones y sistema de diseño completo.
- Enlaces a la ficha o a «Nuevo pedido»: esas páginas aún no existen.

## Decisions

### 1. Nombres nuevos

| En la solicitud | En el código |
| --- | --- |
| `/pedidos?estado=&q=&page=` | `/pedidos?status=&q=&page=`, con el código como valor: `status=CUTTING` |
| Carga, error y vacío | `Loading`, `ErrorState`, `EmptyState` |
| Sesión del taller | `useSession`, `useLogin`, `useLogout` |
| Buscar pedidos | `useSearchOrders`, como en el diagrama 1 |

### 2. Archivos

```
apps/web/src/
  main.tsx            monta la aplicación
  app.tsx             rutas y proveedores
  styles.css          variables y estilos
  domain/             order-status.ts   order-query.ts   order-list-view.ts
                      format.ts         field-errors.ts  return-path.ts
  infrastructure/     api-client.ts     auth-api.ts      orders-api.ts     health-api.ts
  application/        query-client.ts   use-session.ts   use-login.ts      use-logout.ts
                      use-search-orders.ts               use-health.ts
  ui/atoms/           button.tsx        text-input.tsx   page-title.tsx
  ui/molecules/       form-field.tsx    loading.tsx      error-state.tsx   empty-state.tsx
                      status-filter.tsx pagination.tsx
  ui/organisms/       login-form.tsx    app-header.tsx   order-search.tsx  order-list.tsx
                      health-status.tsx
  ui/templates/       page-layout.tsx
  ui/pages/           login-page.tsx    protected-page.tsx  orders-page.tsx
                      error-page.tsx    health-page.tsx
  testing/            setup.ts          server.ts        render-app.tsx    build-order.ts
                      log-in.ts         go-offline.ts    return-to-tab.ts
```

`app.tsx` se separa de `main.tsx` para que las pruebas monten las mismas rutas que el navegador.

### 3. React Router 8 con `createBrowserRouter`

| Ruta | Página | Sesión |
| --- | --- | --- |
| `/` | Redirige a `/pedidos` | — |
| `/login` | `LoginPage` | No |
| `/pedidos` | `ProtectedPage` → `OrdersPage` | Sí |
| `/salud` | `HealthPage` | No |
| Otra, o un fallo al mostrar | `ErrorPage` | No |

- `ErrorPage` es el `errorElement` de la raíz. Sin él, React Router muestra su propia página de error, en inglés.
- **No se usan `loader` ni `action`**: los datos los pide TanStack Query, como fija el stack. Dos sistemas de carga duplicarían caché y estados.
- **La página de salud se conserva** en `/salud` porque `salud-del-servicio` exige una pantalla. *Alternativa:* eliminarla con sus requisitos; perdería una comprobación útil al levantar todo con Docker.

*Alternativa:* `<BrowserRouter>`. Es más corto, pero no tiene `errorElement`.

### 4. Un cliente HTTP cuyos errores se pueden mostrar

`request(schema, path, init)` hace el `fetch`, comprueba la respuesta con el esquema y, si algo falla, lanza `ApiError` con `status` y un `message` en español:

| Fallo | `message` | `status` |
| --- | --- | --- |
| La API responde un error con el formato único | El de la API | El de la API |
| Error sin ese formato, o 2xx que no cumple el contrato | «Ocurrió un error inesperado. Inténtalo de nuevo» | El recibido |
| Sin conexión | «No pudimos conectar con el servicio. Inténtalo de nuevo más tarde» | 0 |

Así la interfaz muestra `error.message` sin conocer HTTP ni arriesgarse a un «Failed to fetch». Una cancelación se relanza tal cual: no es un error para el usuario. `health-api.ts` pasa a usar `request`.

### 5. La sesión es una consulta más

`useSession` consulta `/api/auth/me` con la clave `["session"]` y devuelve el taller o `null`. El 401 se convierte en `null` porque no tener sesión es una respuesta válida; un 500 o un fallo de red sí es un error, y `ProtectedPage` muestra «Reintentar» en vez de expulsar a alguien con sesión.

- **Vencimiento**: el `onError` de `QueryCache` escribe `null` en `["session"]` si cualquier consulta responde 401. `ProtectedPage` lo observa y redirige. Ninguna pantalla tiene que tratar el 401.
- **`staleTime: Infinity`** en la sesión: no hace falta volver a preguntar, porque la API la comprueba en cada petición de datos.
- **Sin reintentos automáticos** en todo el cliente: los predeterminados dejan unos 7 segundos de carga antes del error. El usuario tiene «Reintentar». `use-health.ts` deja de declararlo por su cuenta.
- **`networkMode: "always"`** en consultas y cambios. Por defecto, sin red TanStack Query pausa las peticiones: la carga no terminaría nunca y un cierre de sesión se enviaría al volver la conexión, sin aviso. Se vio al probar el grupo 1 en un navegador real.
- **`refetchOnWindowFocus` no repite una consulta fallida.** Al volver a la pestaña pasaría a carga: se borraría el login a medio escribir y «Reintentar» desaparecería con el foco dentro. Lo encontró `revisor-a11y`. El costo es que `/salud`, sin «Reintentar», ya no se recupera sola: hay que recargarla.

La protección real es la de la API. `ProtectedPage` solo evita mostrar una pantalla sin datos.

### 6. La ruta anterior viaja en el estado del historial

`ProtectedPage` redirige con `<Navigate to="/login" replace state={{ from }} />`, donde `from` es la ruta con sus parámetros. `LoginPage` muestra `<Navigate to={from} replace />` en cuanto hay sesión: sirve tanto al iniciar sesión como para quien ya la tenía.

El estado del historial solo lo escribe la propia aplicación y sobrevive a una recarga. Un parámetro como `?returnTo=` podría traer otro sitio desde un enlace y habría que validarlo. `readReturnPath` comprueba el tipo, porque React Router lo entrega como `any`, y si no es una ruta devuelve `/pedidos`.

### 7. Qué se borra al entrar y al salir

- **Al cerrar sesión**: `queryClient.clear()` y navegar a `/login`. No se escribe `null` en la sesión, porque `ProtectedPage` redirigiría guardando la ruta, y esa ruta puede llevar el nombre de un cliente. El costo es una consulta más a `/api/auth/me`.
- **Al iniciar sesión**: `removeQueries({ type: "inactive" })` antes de guardar el taller. Cubre la sesión que venció sin cerrarse: los pedidos del taller anterior seguirían en memoria. En `/login` lo único activo es la sesión.
- **Si el cierre falla**, se avisa y todo sigue igual: la cookie es `httpOnly` y solo la API puede borrarla.

### 8. Formulario de login sin librería

Campos no controlados, leídos con `FormData` y validados con `loginSchema.safeParse`. Son dos campos: una librería de formularios sería una dependencia sin beneficio.

- **`noValidate`**: sin él, el navegador muestra sus propios mensajes y no los del esquema.
- **`onSubmit` y no `action`**: con `action`, React vacía el formulario al terminar, y tras un 401 habría que escribir el correo otra vez.
- **`toFieldErrors`** deja el primer mensaje de cada campo, la misma regla que `validate` en la API. *Alternativa:* moverla a `packages/schemas`; obligaría a cambiar la API, que está fuera de alcance.
- **El botón no usa `disabled` durante el envío**: un botón deshabilitado pierde el foco. Se marca con `aria-disabled` y se ignora el segundo envío.

### 9. La URL es el único estado de los filtros

- `readOrderQuery(searchParams)` lee cada parámetro con `get` y los pasa por `orderQuerySchema`. `toSearchParams(query)` hace lo contrario y omite los valores predeterminados. La misma función arma la URL de la web y la de la API, porque los parámetros se llaman igual.
- **El campo de búsqueda muestra `q` tal como está en la URL, y la consulta usa la versión del esquema**, sin espacios alrededor. Si el campo mostrara la versión recortada, el espacio de «Salud Paredes» desaparecería al escribirlo.
- **El campo se actualiza con `setSearchParams(…, { replace: true, flushSync: true })`**. React Router aplica las navegaciones como una transición, y React devuelve el valor anterior al campo mientras tanto: el cursor salta.
- **«Atrás» no necesita código**: cambia la URL, y con ella todo lo que se lee de ella.
- **Estado y página son enlaces**, no botones ni un `<select>`. Navegar crea historial sin código, y se pueden abrir en otra pestaña. Un `<select>` recorrido con las flechas crearía una entrada por cada opción. El estado activo lleva `aria-current`.

*Alternativa:* guardar el texto en `useState` y copiarlo a la URL. Necesita un `useEffect` para «Atrás» y da dos fuentes de verdad.

### 10. Listado con TanStack Query

`useSearchOrders(query)` usa la clave `["orders", query]` y pasa el `signal` a `fetch`. La clave impide mostrar una respuesta vieja; el `signal` ahorra el trabajo. La prueba de desorden comprueba el resultado con las dos defensas juntas, y la de cancelación, solo el `signal`.

**La petición espera 300 ms cuando cambia el texto**, dentro de `queryFn`. La letra siguiente cancela la consulta con su `signal`, y una consulta cancelada durante la espera no llega a pedir nada. El campo, la URL y el aviso de carga no esperan. Tampoco la primera carga, el estado ni la página: `previousText` guarda el texto de la consulta anterior, y solo se espera si cambió. Se anota antes de esperar: si se guardara el último texto pedido, volver a él al corregir una letra lo pediría de nuevo, y elegir un estado durante la pausa volvería a esperar. La cancelación sigue haciendo falta para quien escribe con pausas.

*Alternativa:* retrasar el valor con un hook `useDebouncedValue`. Necesita un `useEffect` y una segunda copia de `q`; al elegir un estado durante la espera se pediría el texto anterior, y habría que marcar aparte la lista como en actualización.

**`placeholderData: keepPreviousData`** mantiene la lista anterior, atenuada y con `aria-busy`, mientras llega la nueva. Sin él, cada letra vaciaría la pantalla. La paginación se oculta durante la espera: su número de páginas es el de los filtros anteriores y podría ofrecer una que no existe. No se pierde el foco, porque al paginar ya pasó al título de los resultados.

`getOrderListView`, en `domain/`, decide qué se muestra:

| Condición, en este orden | Vista |
| --- | --- |
| La consulta falló | Error |
| No hay datos, o los datos son de otros filtros y no tienen pedidos | Carga |
| Hay pedidos | Lista |
| `total` mayor que 0 | Página fuera de rango |
| Hay estado o búsqueda | Ningún resultado con estos filtros |
| El resto | Aún no hay pedidos |

La segunda fila evita un aviso falso: al quitar unos filtros sin resultados, la lista anterior está vacía y se leería «Aún no hay pedidos».

### 11. Presentación de los datos

- **Dinero**: `Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" })` sobre céntimos / 100. Aquí la división es segura, porque solo se redondea a 2 decimales para mostrar. El resultado lleva un espacio duro: `S/ 250.00`.
- **Fecha**: `Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeZone: "UTC" })`. `new Date("2026-12-25")` es medianoche UTC; con la hora de Lima se vería el 24.
- **Estado**: `STATUS_LABELS`, de tipo `Record<OrderStatus, string>`: si se agrega un estado y falta su texto, no compila.
- **Lista y no tabla**: cada pedido es un elemento de lista con sus datos en `<dl>`. En pantallas anchas, CSS los alinea en columnas; en 320 píxeles se apilan sin repetir el marcado.

### 12. Foco y avisos

- **`PageTitle`** recibe el foco al montarse, con una función `ref`. Cambiar filtros no vuelve a montar la página, así que el foco sigue donde estaba.
- **El título de los resultados** (`tabIndex={-1}`) recibe el foco al activar «Anterior», «Siguiente», «Reintentar», «Quitar filtros» o «Volver a la primera página». Son los controles que pueden desaparecer al usarlos.
- **La región `role="status"` existe siempre** y lo que cambia es su contenido: carga, vacío o «15 pedidos, página 1 de 2». Una región que aparece ya con texto no siempre se anuncia. `ErrorState` usa `role="alert"`.
- **El error de un campo va en una región `aria-live` que existe siempre.** Al enviar con Enter desde el campo inválido, el foco no se mueve y el mensaje podría no leerse. Por lo mismo, «Ingresando…» está en su propia región y no en el botón.

### 13. Estilos

`styles.css` con variables para color, espacio, radio y foco. Contraste mínimo de 4.5:1 en textos, controles de al menos 44 píxeles de alto y un solo estilo de `:focus-visible`. El estado se muestra con texto; el color solo acompaña.

### 14. Pruebas

- **Se prueba la aplicación completa**: `renderApp("/pedidos?status=READY")` monta las rutas reales con un `QueryClient` nuevo y el historial de jsdom. Solo la red es falsa. Las reglas de `domain/` tienen además pruebas propias.
- **La configuración va en `vite.config.ts`**, con `defineConfig` de `vitest/config`: web y pruebas compilan igual.
- **`onUnhandledFrame: "error"`** en MSW, su nombre desde la versión 3: una petición sin respuesta preparada hace fallar la prueba.
- **Sin `@testing-library/jest-dom`**: `getByRole("textbox", { name, description })` ya comprueba la etiqueta y el error asociado.
- **`npm test` de la raíz no cambia**: recorre los workspaces con script `test`. Las pruebas de la web no necesitan PostgreSQL.

## Risks / Trade-offs

- [Sin filtro, los entregados más antiguos salen primero, porque la API ordena por fecha ascendente] → `api-pedidos` dejó esta decisión para la pantalla. Se mantiene: un filtro predeterminado haría que `/pedidos` no dijera lo que muestra. «Pendiente» queda a un clic.
- [Los resultados de una búsqueda tardan 300 ms más] → Es el costo de no pedir por cada letra. La lista se marca como en actualización desde la primera.
- [Mientras llega la respuesta se ve la lista anterior] → Atenuada y con `aria-busy`.
- [Si el foco está en la paginación y se pulsa «Atrás», o la API se cae mientras el taller mira otra pestaña, el enlace desaparece y el foco se pierde] → Se acepta: nadie activó ese control, y mover el foco sin una acción desorienta. El error se anuncia con `role="alert"`.
- [React Router 8 y MSW 3 son versiones recientes] → El prototipo cubrió rutas, historial, cancelación, tipos y build.
- [Node anterior a 22.22.2 queda sin soporte] → `engines` lo declara y npm avisa al instalar.
- [Un 401 en una mutación no pasa por `QueryCache`] → Hoy solo hay login y cierre de sesión, que lo tratan aparte. El cambio que agregue crear o editar deberá cubrirlo en `MutationCache`.
- [jsdom no aplica estilos ni mide la pantalla] → Foco visible, contraste y 320 píxeles se revisan en un navegador real.
