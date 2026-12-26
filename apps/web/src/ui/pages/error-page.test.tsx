import { screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { currentUrl, renderApp } from "../../testing/render-app";

const health = vi.hoisted(() => ({ fails: false }));

// Un fallo al mostrar una página no se puede provocar desde la red: se simula en una de ellas.
vi.mock("./health-page", () => ({
  HealthPage: () => {
    if (health.fails) throw new Error("detalle técnico");
    return null;
  },
}));

afterEach(() => {
  health.fails = false;
  vi.restoreAllMocks();
});

test("una dirección inexistente ofrece ir a los pedidos", async () => {
  renderApp("/no-existe");

  const title = await screen.findByRole("heading", { level: 1, name: "No encontramos esta página" });
  expect(document.activeElement).toBe(title);
  expect(screen.getByRole("link", { name: "Ir a los pedidos" }).getAttribute("href")).toBe("/pedidos");
  expect(currentUrl()).toBe("/no-existe");
});

test("un fallo al mostrar una página no revela detalles técnicos", async () => {
  // React y React Router escriben el error en la consola: aquí es lo esperado.
  vi.spyOn(console, "error").mockImplementation(() => {});
  health.fails = true;
  renderApp("/salud");

  await screen.findByRole("heading", { level: 1, name: "Ocurrió un error inesperado" });
  expect(screen.getByRole("link", { name: "Ir a los pedidos" }).getAttribute("href")).toBe("/pedidos");
  expect(document.body.textContent).not.toContain("detalle técnico");
});
