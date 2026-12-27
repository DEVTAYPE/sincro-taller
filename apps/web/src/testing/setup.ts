import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll } from "vitest";
import { resetData, server } from "./server";

// jsdom no dibuja la página, así que no trae esta función.
Element.prototype.scrollIntoView = () => {};

// Una petición sin respuesta preparada hace fallar la prueba en vez de salir a la red.
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));

afterEach(() => {
  // Testing Library solo limpia por su cuenta si Vitest expone sus funciones como globales.
  cleanup();
  server.resetHandlers();
  resetData();
});

afterAll(() => server.close());
