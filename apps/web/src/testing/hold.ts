import { http } from "msw";
import { server } from "./server";

// Retiene las respuestas de la API hasta llamar a la función que devuelve.
export function hold(method: "get" | "post" | "put" | "patch" | "delete", path = "/api/orders"): () => void {
  let release = (): void => undefined;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  // Al no devolver nada, MSW sigue con la respuesta habitual.
  server.use(http[method](path, () => pending));
  return release;
}
