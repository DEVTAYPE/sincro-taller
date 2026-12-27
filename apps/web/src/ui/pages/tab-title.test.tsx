import { screen, waitFor } from "@testing-library/react";
import { http } from "msw";
import { beforeEach, describe, expect, test } from "vitest";
import { buildOrder } from "../../testing/build-order";
import { findStatus } from "../../testing/find-status";
import { hold } from "../../testing/hold";
import { renderApp } from "../../testing/render-app";
import { errorResponse, rosa, server, setOrders, setSession } from "../../testing/server";

const order = buildOrder({ customerName: "Lucía Fernández" });

const findTabTitle = (title: string) => waitFor(() => expect(document.title).toBe(title));
const findTitle = (name: string) => screen.findByRole("heading", { level: 1, name });

beforeEach(() => {
  setSession(rosa);
  setOrders(rosa, [order]);
});

describe("nombre de la página en la pestaña", () => {
  test.each([
    ["Pedidos", "/pedidos?status=PENDING"],
    ["Nuevo pedido", "/pedidos/nuevo"],
    ["Editar pedido", `/pedidos/${order.id}/editar`],
    ["No encontramos el pedido", "/pedidos/otro"],
    ["Estado del servicio", "/salud"],
    ["No encontramos esta página", "/no-existe"],
  ])("«%s»", async (name, url) => {
    renderApp(url);

    await findTitle(name);
    expect(document.title).toBe(`${name} | Sincro Taller`);
  });

  test("«Iniciar sesión»", async () => {
    setSession(null);
    renderApp("/login");

    await findTitle("Iniciar sesión");
    expect(document.title).toBe("Iniciar sesión | Sincro Taller");
  });

  test.each([
    ["No pudimos comprobar tu sesión", "/api/auth/me"],
    ["No pudimos cargar el pedido", "/api/orders/:id"],
  ])("«%s», si falla la consulta", async (name, path) => {
    server.use(http.get(path, () => errorResponse(500, "Ocurrió un error inesperado. Inténtalo de nuevo")));
    renderApp(`/pedidos/${order.id}`);

    await findTitle(name);
    expect(document.title).toBe(`${name} | Sincro Taller`);
  });

  // Mientras carga, el foco está en el documento, y un lector de pantalla lee este título.
  test("la edición lo muestra desde que empieza a cargar", async () => {
    hold("get", "/api/orders/:id");
    renderApp(`/pedidos/${order.id}/editar`);

    await findStatus("Cargando el pedido…");
    expect(document.title).toBe("Editar pedido | Sincro Taller");
  });

  test("la ficha no muestra el del cliente, que quedaría en el historial del navegador", async () => {
    const release = hold("get", "/api/orders/:id");
    const { user } = renderApp("/pedidos");
    await user.click(await screen.findByRole("link", { name: "Lucía Fernández" }));

    await findStatus("Cargando el pedido…");
    expect(document.title).toBe("Ficha del pedido | Sincro Taller");
    release();
    await findTitle("Pedido de Lucía Fernández");
    expect(document.title).toBe("Ficha del pedido | Sincro Taller");

    await user.click(screen.getByRole("link", { name: "Volver a los pedidos" }));
    await findTabTitle("Pedidos | Sincro Taller");
  });
});
