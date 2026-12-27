# Sincro Taller

App para talleres de costura a medida. Cada pedido vive en una ficha con sus medidas, su estado, el adelanto y un enlace de seguimiento para el cliente.

## Probar con Docker

Solo hace falta Docker Desktop encendido. Desde la raíz del repositorio:

```powershell
docker compose up
```

La primera vez descarga y construye las imágenes, y puede tardar unos minutos. Después, abre <http://localhost:8080> e ingresa con uno de los talleres de ejemplo:

| Taller | Correo | Contraseña |
| --- | --- | --- |
| Taller Rosa | `rosa@taller.test` | `costura-rosa-2026` |
| Sastrería Manuel | `manuel@taller.test` | `costura-manuel-2026` |

Cómo se usa, paso a paso y con imágenes: [MANUAL.md](MANUAL.md).

La dirección con el puerto 3000 que aparece en el registro es interna: desde el navegador se usa siempre la del 8080.

**Ver un fallo simulado.** Viene activado. En la ficha de un pedido que no esté entregado, marca «Simular fallo del servidor» y pulsa «Pasar a…»: el estado cambia, vuelve al anterior y aparece el aviso.

**Detener.** Con `Ctrl+C`, o desde otra consola con el comando de abajo. Los pedidos y las sesiones se conservan. Al volver a arrancar se crean los datos de ejemplo que falten: un pedido de ejemplo eliminado reaparece, con otro enlace de seguimiento.

```powershell
docker compose down
```

**Después de actualizar el código.** Hay que volver a construir las imágenes:

```powershell
docker compose up --build
```

**Empezar de cero.** Este comando borra todos los datos, **también los de desarrollo**, porque `npm run dev` usa la misma base:

```powershell
docker compose down -v
```

Si Docker avisa que el puerto 8080 o el 5432 está ocupado, cierra el programa que lo usa. En el 5432 suele ser un PostgreSQL instalado en la computadora.

Las contraseñas y los secretos de `docker-compose.yml` son públicos: sirven para probar la aplicación, no para producción.

## Desarrollo

Hacen falta Node.js 22.22.2 o superior y Docker Desktop. En PowerShell, desde la raíz:

```powershell
npm install
Copy-Item apps/api/.env.example apps/api/.env
```

Completa `SESSION_SECRET` en `apps/api/.env`; el propio archivo explica cómo generarlo. Después:

```powershell
docker compose up -d db
npm run db:migrate
npm run db:seed
npm run dev
```

La web queda en <http://localhost:5173>. Los talleres de ejemplo y sus contraseñas están al final de `apps/api/.env.example`.

| Comando | Qué hace |
| --- | --- |
| `npm test` | Todas las pruebas. Las de la API necesitan la base de datos encendida |
| `npm run test:e2e` | Las pruebas en un navegador real, explicadas abajo |
| `npm run capturas` | Vuelve a tomar las imágenes de `MANUAL.md`, en `docs/manual/`. Usa la base y los puertos de `npm run test:e2e`: no se ejecutan a la vez |
| `npm run typecheck` y `npm run lint` | Revisan los tipos y el estilo del código |

`npm run dev` se puede usar con la aplicación de Docker encendida. Comparten los datos, pero no la sesión: ingresar en una cierra la de la otra.

## Pruebas en el navegador

Recorren la aplicación completa en Chromium: la web, la API y PostgreSQL, sin respuestas simuladas. El navegador se instala una sola vez y ocupa cerca de 1 GB:

```powershell
npx playwright install chromium
```

Después, con la base de datos encendida:

```powershell
npm run test:e2e
```

El comando levanta su propia API y su propia web en los puertos 3100 y 5273, y las cierra al terminar. Se puede usar con `npm run dev` abierto.

Tampoco toca tus datos: en el servidor de `DATABASE_URL` crea otra base, con el mismo nombre terminado en `_e2e` (`sincro_taller_e2e`). La borra y la vuelve a crear en cada ejecución.

Si una prueba falla, guarda un trace: un registro para revisar paso a paso qué ocurrió. La consola muestra el comando que lo abre, con una ruta que parte de `e2e/`. Desde la raíz:

```powershell
Set-Location e2e
npx playwright show-trace test-results\<carpeta de la prueba>\trace.zip
```

## Modo prueba: simular un fallo del servidor

Al cambiar el estado de un pedido, la ficha muestra el nuevo al instante, sin esperar a la API. Si el cambio falla, vuelve al anterior y lo explica con un aviso. El modo prueba permite verlo sin romper nada.

Con Docker ya viene activo. Con `npm run dev` necesita dos variables, porque la web muestra la casilla y la API decide si acepta el fallo:

| Archivo | Variable |
| --- | --- |
| `apps/web/.env` | `VITE_TEST_MODE=true` |
| `apps/api/.env` | `ALLOW_SIMULATED_FAILURE=true` |

`apps/web/.env` no existe al principio. Se crea con `Copy-Item apps/web/.env.example apps/web/.env`.

1. Reinicia `npm run dev` y abre la ficha de un pedido que no esté entregado.
2. Marca «Simular fallo del servidor» y pulsa «Pasar a…». El estado cambia, vuelve al anterior y aparece el aviso.
3. Desmarca la casilla y pulsa otra vez: el pedido avanza.

La casilla agrega el encabezado `X-Simulate-Failure: 1` al cambio de estado, y la API responde con un error 500 sin tocar el pedido. Con solo la variable de la web, la casilla aparece pero no tiene efecto. En desarrollo las dos vienen desactivadas, y así deben quedar en producción.
