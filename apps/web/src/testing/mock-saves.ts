import { http } from "msw";
import { server } from "./server";

const PATHS = { post: "/api/orders", put: "/api/orders/:id" };

// Anota lo que recibe la API al crear (post) o editar (put) un pedido. Responde con cada respuesta
// indicada, en orden, y después como siempre.
export function mockSaves(method: "post" | "put", ...responses: (() => Response)[]): unknown[] {
  const bodies: unknown[] = [];
  server.use(
    http[method](PATHS[method], async ({ request }) => {
      // Una copia: el cuerpo se lee una sola vez, y también lo necesita la respuesta habitual.
      bodies.push(await request.clone().json());
      return responses.shift()?.();
    }),
  );
  return bodies;
}
