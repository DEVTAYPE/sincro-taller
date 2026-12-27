# Sincro Taller

App para talleres de costura a medida. Cada pedido vive en una ficha con sus medidas, su estado, el adelanto y un enlace de seguimiento para el cliente.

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
| `npm run typecheck` y `npm run lint` | Revisan los tipos y el estilo del código |

## Modo prueba: simular un fallo del servidor

Al cambiar el estado de un pedido, la ficha muestra el nuevo al instante, sin esperar a la API. Si el cambio falla, vuelve al anterior y lo explica con un aviso. El modo prueba permite verlo sin romper nada.

Necesita dos variables, porque la web muestra la casilla y la API decide si acepta el fallo:

| Archivo | Variable |
| --- | --- |
| `apps/web/.env` | `VITE_TEST_MODE=true` |
| `apps/api/.env` | `ALLOW_SIMULATED_FAILURE=true` |

`apps/web/.env` no existe al principio. Se crea con `Copy-Item apps/web/.env.example apps/web/.env`.

1. Reinicia `npm run dev` y abre la ficha de un pedido que no esté entregado.
2. Marca «Simular fallo del servidor» y pulsa «Pasar a…». El estado cambia, vuelve al anterior y aparece el aviso.
3. Desmarca la casilla y pulsa otra vez: el pedido avanza.

La casilla agrega el encabezado `X-Simulate-Failure: 1` al cambio de estado, y la API responde con un error 500 sin tocar el pedido. Con solo la variable de la web, la casilla aparece pero no tiene efecto. Las dos vienen desactivadas y así deben quedar en producción.
