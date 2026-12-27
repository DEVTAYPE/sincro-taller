import { screen } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import { http } from "msw";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { buildOrder, buildOrders } from "../../testing/build-order";
import { findStatus } from "../../testing/find-status";
import { hold } from "../../testing/hold";
import { fill } from "../../testing/order-form-fields";
import { readSheet } from "../../testing/read-sheet";
import { recordAnnouncements } from "../../testing/record-announcements";
import { currentUrl, renderApp } from "../../testing/render-app";
import { returnToTab } from "../../testing/return-to-tab";
import { errorResponse, manuel, rosa, server, setOrders, setSession } from "../../testing/server";

const ORDER_PATH = "/api/orders/:id";
const UNEXPECTED = "Ocurrió un error inesperado. Inténtalo de nuevo";
const NOT_FOUND = "No encontramos el pedido";

const findTitle = (name: string) => screen.findByRole("heading", { level: 1, name });
const link = (name: string) => screen.getByRole<HTMLAnchorElement>("link", { name });
const goBackToList = (user: UserEvent) => user.click(link("Volver a los pedidos"));

// Falla las consultas del pedido y las cuenta.
function failOrder() {
  const handler = vi.fn(() => errorResponse(500, UNEXPECTED));
  server.use(http.get(ORDER_PATH, () => handler()));
  return handler;
}

beforeEach(() => setSession(rosa));

describe("datos del pedido", () => {
  test("muestra todos, y de las medidas solo las registradas", async () => {
    const order = buildOrder({ customerName: "Salud Paredes", status: "CUTTING" });
    setOrders(rosa, [order]);
    renderApp(`/pedidos/${order.id}`);
    await findTitle("Pedido de Salud Paredes");

    expect(readSheet()).toEqual({
      Cliente: "Salud Paredes",
      Teléfono: "900000004",
      Prenda: "Vestido de novia",
      Estado: "En corte",
      Entrega: "25 dic. 2026",
      Total: "S/\u00a0350.00",
      Adelanto: "S/\u00a0100.00",
      Saldo: "S/\u00a0250.00",
      Busto: "88 cm",
      Cintura: "68.5 cm",
    });
    expect(screen.getByText("Traerá los zapatos a la primera prueba.")).toBeTruthy();
  });

  test("avisa cuando no hay medidas ni notas", async () => {
    const order = buildOrder({ measurements: {}, notes: null });
    setOrders(rosa, [order]);
    renderApp(`/pedidos/${order.id}`);

    expect(await screen.findByText("Sin medidas registradas")).toBeTruthy();
    expect(screen.getByText("Sin notas")).toBeTruthy();
  });
});

describe("carga, error y pedido inexistente", () => {
  test("mientras la respuesta no llega anuncia la carga", async () => {
    const order = buildOrder();
    setOrders(rosa, [order]);
    const release = hold("get", ORDER_PATH);
    const announcements = recordAnnouncements();
    renderApp(`/pedidos/${order.id}`);

    await findStatus("Cargando el pedido…");
    // Sin «Comprobando tu sesión…»: una respuesta rápida llega antes que su texto.
    expect(announcements).toEqual(["Cargando el pedido…"]);
    release();
    await findTitle("Pedido de Lucía Fernández");
    expect(screen.queryByText("Cargando el pedido…")).toBeNull();
  });

  test("al reintentar anuncia la espera, y al llegar el pedido el foco va al título", async () => {
    const order = buildOrder();
    setOrders(rosa, [order]);
    failOrder();
    const { user } = renderApp(`/pedidos/${order.id}`);
    expect((await screen.findByRole("alert")).textContent).toBe(UNEXPECTED);
    const region = screen.getByRole("status");
    expect(region.textContent).toBe("");

    server.resetHandlers();
    const release = hold("get", ORDER_PATH);
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    await findStatus("Cargando el pedido…");
    // La región ya existía: si apareciera con su texto, un lector de pantalla podría no leerlo.
    expect(screen.getByRole("status")).toBe(region);
    expect(screen.queryByRole("alert")).toBeNull();

    release();
    const title = await findTitle("Pedido de Lucía Fernández");
    expect(document.activeElement).toBe(title);
    expect(readSheet()).toMatchObject({ Prenda: "Vestido de novia" });
  });

  // El botón desaparece al pulsarlo: sin un título nuevo, el foco se perdería.
  test("si al reintentar falla otra vez, el foco va al título del error", async () => {
    failOrder();
    const { user } = renderApp(`/pedidos/${crypto.randomUUID()}`);
    await screen.findByRole("alert");
    const release = hold("get", ORDER_PATH);
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    await findStatus("Cargando el pedido…");
    release();

    const title = await findTitle("No pudimos cargar el pedido");
    expect(document.activeElement).toBe(title);
    expect(screen.getByRole("alert").textContent).toBe(UNEXPECTED);
  });

  // «a%2Fb» es un solo identificador: sin volver a codificarlo, la petición iría a otra ruta de la API.
  test.each([
    ["inexistente", crypto.randomUUID()],
    ["de otro taller", "00000000-0000-4000-9000-000000000016"],
    ["con un identificador inválido", "a%2Fb"],
  ])("un pedido %s no se encuentra, y solo se puede volver al listado", async (_case, id) => {
    setOrders(rosa, [buildOrder()]);
    setOrders(manuel, [buildOrder({ id: "00000000-0000-4000-9000-000000000016" })]);
    renderApp(`/pedidos/${id}`);

    const title = await findTitle(NOT_FOUND);
    expect(document.activeElement).toBe(title);
    expect(link("Volver a los pedidos").pathname).toBe("/pedidos");
    expect(screen.queryByRole("button", { name: "Reintentar" })).toBeNull();
  });

  test("si falla la actualización al volver a la pestaña, los datos siguen visibles", async () => {
    const order = buildOrder();
    setOrders(rosa, [order]);
    renderApp(`/pedidos/${order.id}`);
    const title = await findTitle("Pedido de Lucía Fernández");
    const update = failOrder();
    await returnToTab();

    expect(update).toHaveBeenCalledOnce();
    expect(document.contains(title)).toBe(true);
    expect(readSheet()).toMatchObject({ Prenda: "Vestido de novia" });
    expect(screen.queryByRole("alert")).toBeNull();
  });

  test("si al volver a la pestaña el pedido ya no existe, lo dice en vez de mostrar sus datos", async () => {
    const order = buildOrder();
    setOrders(rosa, [order]);
    renderApp(`/pedidos/${order.id}`);
    await findTitle("Pedido de Lucía Fernández");
    setOrders(rosa, []);
    await returnToTab();

    const title = await findTitle(NOT_FOUND);
    expect(document.activeElement).toBe(title);
  });
});

describe("enlaces", () => {
  const FILTERED_LIST = "/pedidos?status=READY&q=sal&page=2";

  // El único pedido de la segunda página, desde un listado con todos los filtros.
  async function openFromFilteredList() {
    setOrders(rosa, buildOrders(11, { customerName: "Salud Paredes", status: "READY" }));
    const app = renderApp(FILTERED_LIST);
    await app.user.click(await screen.findByRole("link", { name: "Salud Paredes" }));
    await findTitle("Pedido de Salud Paredes");
    return app;
  }

  test("con Enter en el cliente de un pedido se abre su ficha, con el foco en el título", async () => {
    const order = buildOrder({ customerName: "Salud Paredes" });
    setOrders(rosa, [buildOrder({ customerName: "Marta Quispe" }), order]);
    const { user } = renderApp("/pedidos");
    (await screen.findByRole("link", { name: "Salud Paredes" })).focus();
    await user.keyboard("{Enter}");

    const title = await findTitle("Pedido de Salud Paredes");
    expect(document.activeElement).toBe(title);
    expect(currentUrl()).toBe(`/pedidos/${order.id}`);
  });

  // Al recorrerlos con Tab se oye solo cada enlace, sin el resto del pedido.
  test("la prenda distingue los enlaces de dos pedidos del mismo cliente", async () => {
    setOrders(rosa, [buildOrder({ garment: "Falda recta" }), buildOrder({ garment: "Vestido de novia" })]);
    renderApp("/pedidos");

    expect(await screen.findByRole("link", { name: "Lucía Fernández", description: "Falda recta" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Lucía Fernández", description: "Vestido de novia" })).toBeTruthy();
  });

  test("volver muestra el listado con sus filtros", async () => {
    const { user } = await openFromFilteredList();
    await goBackToList(user);

    await findTitle("Pedidos");
    expect(currentUrl()).toBe(FILTERED_LIST);
  });

  test.each([
    ["guardar", "button", "Guardar cambios"],
    ["cancelar", "link", "Cancelar"],
  ])("volver conserva los filtros también después de editar y %s", async (_case, role, name) => {
    const { user } = await openFromFilteredList();
    await user.click(link("Editar pedido"));
    await findTitle("Editar pedido");
    await fill(user, { Prenda: "Falda recta" });
    await user.click(screen.getByRole(role, { name }));
    await findTitle("Pedido de Salud Paredes");
    await goBackToList(user);

    await findTitle("Pedidos");
    expect(currentUrl()).toBe(FILTERED_LIST);
  });

  test("desde una ficha abierta directamente, volver muestra el listado sin filtros", async () => {
    const order = buildOrder();
    setOrders(rosa, [order]);
    const { user } = renderApp(`/pedidos/${order.id}`);
    await findTitle("Pedido de Lucía Fernández");
    await goBackToList(user);

    await findTitle("Pedidos");
    expect(currentUrl()).toBe("/pedidos");
  });
});
