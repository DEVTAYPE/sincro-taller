import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll } from "vitest";
import { server, setSession } from "./server";

// Una petición sin respuesta preparada hace fallar la prueba en vez de salir a la red.
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));

afterEach(() => {
  // Testing Library solo limpia por su cuenta si Vitest expone sus funciones como globales.
  cleanup();
  server.resetHandlers();
  setSession(null);
});

afterAll(() => server.close());
