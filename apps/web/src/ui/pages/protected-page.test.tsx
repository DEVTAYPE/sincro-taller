import { act, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, test } from "vitest";
import { findStatus } from "../../testing/find-status";
import { goOffline } from "../../testing/go-offline";
import { logIn } from "../../testing/log-in";
import { currentUrl, renderApp } from "../../testing/render-app";
import { errorResponse, rosa, server, setSession } from "../../testing/server";

const findOrders = () => screen.findByRole("heading", { level: 1, name: "Pedidos" });
const findLogin = () => screen.findByRole("heading", { level: 1, name: "Iniciar sesión" });

describe("páginas protegidas", () => {
  test("mientras comprueba la sesión muestra la carga, y sin sesión lleva al login", async () => {
    let respond = (): void => undefined;
    const pending = new Promise<void>((resolve) => {
      respond = resolve;
    });
    server.use(
      http.get("/api/auth/me", async () => {
        await pending;
        return errorResponse(401, "Debes iniciar sesión");
      }),
    );
    renderApp("/pedidos");

    // El texto entra un momento después que su región: si llegaran juntos, Chrome no lo anunciaría.
    expect(screen.getByRole("status").textContent).toBe("");
    await findStatus("Comprobando tu sesión…");
    expect(screen.queryByRole("heading", { name: "Pedidos" })).toBeNull();
    respond();

    const title = await findLogin();
    expect(document.activeElement).toBe(title);
    expect(currentUrl()).toBe("/login");
  });

  test.each([
    ["un error 500", () => errorResponse(500, "Ocurrió un error inesperado. Inténtalo de nuevo")],
    ["un fallo de red", () => HttpResponse.error()],
  ])("%s al comprobar la sesión permite reintentar, sin ir al login", async (_case, respond) => {
    setSession(rosa);
    server.use(http.get("/api/auth/me", respond));
    const { user } = renderApp("/pedidos?page=2");

    await screen.findByRole("alert");
    expect(currentUrl()).toBe("/pedidos?page=2");
    server.resetHandlers();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));

    const title = await findOrders();
    expect(document.activeElement).toBe(title);
    expect(currentUrl()).toBe("/pedidos?page=2");
  });

  test("con el navegador desconectado muestra el error, en vez de una carga sin fin", async () => {
    goOffline();
    renderApp("/pedidos");

    await screen.findByRole("alert");
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeTruthy();
  });

  test("la raíz lleva a los pedidos", async () => {
    setSession(rosa);
    renderApp("/");

    await findOrders();
    expect(currentUrl()).toBe("/pedidos");
  });
});

describe("regreso a la ruta anterior", () => {
  test("vuelve a la dirección pedida, y «Atrás» no pasa por el login", async () => {
    window.history.pushState(null, "", "/salud");
    const { user } = renderApp("/pedidos?status=READY&page=2");
    await logIn(user);

    await findOrders();
    expect(currentUrl()).toBe("/pedidos?status=READY&page=2");

    act(() => window.history.back());
    await waitFor(() => expect(currentUrl()).toBe("/salud"));
  });

  test("ignora un destino externo escrito en el enlace", async () => {
    const { user } = renderApp("/login?from=https://otro.test&returnTo=//otro.test");
    await logIn(user);

    await findOrders();
    expect(currentUrl()).toBe("/pedidos");
  });

  test("con la sesión abierta, el login lleva a los pedidos", async () => {
    setSession(rosa);
    renderApp("/login");

    await findOrders();
    expect(currentUrl()).toBe("/pedidos");
  });
});

describe("cierre de sesión", () => {
  const logOutButton = () => screen.getByRole("button", { name: "Cerrar sesión" });

  test("borra los datos, lleva al login y no guarda la ruta", async () => {
    setSession(rosa);
    const { user, queryClient } = renderApp("/pedidos?status=READY&q=salud");
    await findOrders();
    queryClient.setQueryData(["orders"], "Datos del taller");
    await user.click(logOutButton());

    await screen.findByLabelText("Correo");
    expect(currentUrl()).toBe("/login");
    expect(queryClient.getQueryData(["orders"])).toBeUndefined();
    expect(screen.queryByText(rosa.workshopName)).toBeNull();

    await logIn(user);
    await findOrders();
    expect(currentUrl()).toBe("/pedidos");
  });

  test("si falla, avisa, mantiene la página y permite intentarlo otra vez", async () => {
    setSession(rosa);
    server.use(http.post("/api/auth/logout", () => HttpResponse.error()));
    const { user } = renderApp("/pedidos?page=2");
    await findOrders();
    await user.click(logOutButton());

    expect((await screen.findByRole("alert")).textContent).toBe("No pudimos cerrar la sesión. Inténtalo de nuevo");
    expect(screen.getByText(rosa.workshopName)).toBeTruthy();
    expect(currentUrl()).toBe("/pedidos?page=2");

    server.resetHandlers();
    await user.click(logOutButton());
    await findLogin();
  });
});
