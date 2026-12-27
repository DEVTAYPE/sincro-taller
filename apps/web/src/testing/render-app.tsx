import { cleanup, render } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { onTestFinished } from "vitest";
import { App, createAppRouter } from "../app";
import { createQueryClient } from "../application/query-client";

// Monta la aplicación completa, con sus rutas reales y el historial del navegador simulado.
// Cada prueba recibe su propia caché.
export function renderApp(url: string) {
  window.history.pushState(null, "", url);
  return mountApp();
}

// Como recargar la página: se pierde la memoria, pero no la dirección ni el estado del historial.
export function reloadApp() {
  cleanup();
  return mountApp();
}

function mountApp() {
  const router = createAppRouter();
  // Sin esto, el router de una prueba seguiría escuchando «Atrás» en las siguientes.
  onTestFinished(() => router.dispose());

  const queryClient = createQueryClient();
  render(<App router={router} queryClient={queryClient} />);
  return { queryClient, user: userEvent.setup() };
}

export function currentUrl(): string {
  return window.location.pathname + window.location.search;
}
