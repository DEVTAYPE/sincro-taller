import { screen, waitFor } from "@testing-library/react";
import { delay, http, HttpResponse } from "msw";
import { describe, expect, test } from "vitest";
import { currentUrl, renderApp } from "../../testing/render-app";
import { server } from "../../testing/server";

const SUCCESS = "El servicio funciona correctamente.";
const FAILURE = "No pudimos conectar con el servicio. Inténtalo de nuevo más tarde.";

describe("/salud", () => {
  test("se abre sin sesión y anuncia que el servicio funciona", async () => {
    renderApp("/salud");

    await waitFor(() => expect(screen.getByRole("status").textContent).toBe(SUCCESS));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(currentUrl()).toBe("/salud");
  });

  test("muestra la carga mientras la respuesta no llega", async () => {
    server.use(http.get("/api/health", () => delay("infinite")));
    renderApp("/salud");

    expect((await screen.findByRole("status")).textContent).toBe("Comprobando el servicio…");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  test.each([
    ["la API está apagada", () => HttpResponse.error()],
    ["la API responde un código de error", () => new HttpResponse(null, { status: 500 })],
    ["la respuesta no cumple el contrato", () => HttpResponse.json({ status: "otro" })],
  ])("reemplaza la carga por un error si %s", async (_case, respond) => {
    server.use(http.get("/api/health", respond));
    renderApp("/salud");
    const loading = await screen.findByRole("status");

    const error = await screen.findByRole("alert");
    expect(error.textContent).toBe(FAILURE);
    // Un elemento nuevo: cambiar el rol de uno que ya existe no siempre se anuncia.
    expect(error).not.toBe(loading);
    expect(screen.queryByRole("status")).toBeNull();
  });
});
