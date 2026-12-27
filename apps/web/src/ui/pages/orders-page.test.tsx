import { act, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, test } from "vitest";
import { buildOrder, buildOrders } from "../../testing/build-order";
import { logIn } from "../../testing/log-in";
import { currentUrl, renderApp } from "../../testing/render-app";
import { errorResponse, manuel, rosa, server, setOrders, setSession } from "../../testing/server";

const LOADING = "Cargando pedidos…";
const NO_ORDERS = "Aún no hay pedidos";
const NO_MATCHES = "Ningún pedido coincide con estos filtros";
const UNEXPECTED = "Ocurrió un error inesperado. Inténtalo de nuevo";

const list = () => screen.getByRole("list", { name: "Pedidos" });
const link = (name: string) => screen.getByRole("link", { name });
const retryButton = () => screen.findByRole("button", { name: "Reintentar" });
const resultsTitle = () => screen.getByRole("heading", { level: 2, name: "Resultados" });

// Lo que muestra un pedido junto a cada nombre de dato.
function fieldOf(order: HTMLElement, term: string): string | null | undefined {
  return within(order).getByText(term).nextElementSibling?.textContent;
}

function customers() {
  const orders = screen.queryByRole("list", { name: "Pedidos" });
  return orders && within(orders).getAllByRole("listitem").map((order) => fieldOf(order, "Cliente"));
}

function activeFilters() {
  const filters = within(screen.getByRole("navigation", { name: "Filtrar por estado" })).getAllByRole("link");
  return filters.filter((filter) => filter.getAttribute("aria-current") === "true").map((filter) => filter.textContent);
}

// Espera el mensaje de la región que anuncian los lectores de pantalla.
async function findStatus(message: string): Promise<void> {
  await waitFor(() => expect(screen.getByRole("status").textContent).toBe(message));
}

function goBack(): void {
  act(() => window.history.back());
}

// Retiene las respuestas del listado hasta que se llama a la función que devuelve.
function holdOrders(): () => void {
  let release = (): void => undefined;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  // Al no devolver nada, MSW sigue con la respuesta habitual.
  server.use(http.get("/api/orders", () => pending));
  return release;
}

function failOrders(): void {
  server.use(http.get("/api/orders", () => errorResponse(500, UNEXPECTED)));
}

beforeEach(() => setSession(rosa));

describe("datos de cada pedido", () => {
  test("muestra cliente, prenda, estado, entrega y saldo", async () => {
    setOrders(rosa, [
      buildOrder({ customerName: "Salud Paredes", garment: "Falda recta", status: "CUTTING", dueDate: "2026-12-25", balanceCents: 25000 }),
    ]);
    renderApp("/pedidos");
    await findStatus("1 pedido, página 1 de 1");

    const [order] = within(list()).getAllByRole("listitem");
    if (!order) throw new Error("No se muestra ningún pedido");
    expect(fieldOf(order, "Cliente")).toBe("Salud Paredes");
    expect(fieldOf(order, "Prenda")).toBe("Falda recta");
    expect(fieldOf(order, "Estado")).toBe("En corte");
    expect(fieldOf(order, "Entrega")).toBe("25 dic. 2026");
    expect(fieldOf(order, "Saldo")).toBe("S/\u00a0250.00");
  });
});

describe("filtros en la URL", () => {
  test("un enlace con filtros muestra esos resultados", async () => {
    setOrders(rosa, [
      ...buildOrders(11, { customerName: "Salud Paredes", status: "READY" }),
      buildOrder({ customerName: "Rosalía Vega", status: "READY" }),
      buildOrder({ customerName: "Marta Quispe", status: "READY" }),
      buildOrder({ customerName: "Salomé Rojas", status: "PENDING" }),
    ]);
    renderApp("/pedidos?status=READY&q=sal&page=2");

    await findStatus("12 pedidos, página 2 de 2");
    expect(customers()).toEqual(["Salud Paredes", "Rosalía Vega"]);
    expect(activeFilters()).toEqual(["Listo"]);
    expect(currentUrl()).toBe("/pedidos?status=READY&q=sal&page=2");
  });

  test("sin parámetros muestra la primera página de todos los estados", async () => {
    setOrders(rosa, [...buildOrders(8, { status: "PENDING" }), ...buildOrders(7, { status: "DELIVERED" })]);
    renderApp("/pedidos");

    await findStatus("15 pedidos, página 1 de 2");
    expect(customers()).toHaveLength(10);
    expect(activeFilters()).toEqual(["Todos"]);
  });

  test("un parámetro inválido no afecta a los demás", async () => {
    setOrders(rosa, [
      buildOrder({ customerName: "Salud Paredes", status: "CUTTING" }),
      buildOrder({ customerName: "Marta Quispe" }),
      buildOrder({ customerName: "Salomé Rojas", status: "READY" }),
    ]);
    renderApp("/pedidos?status=OTRO&q=sal&page=abc");

    await findStatus("2 pedidos, página 1 de 1");
    expect(customers()).toEqual(["Salud Paredes", "Salomé Rojas"]);
    expect(activeFilters()).toEqual(["Todos"]);
  });
});

describe("carga y error", () => {
  test("mientras la respuesta no llega muestra la carga, y no el listado vacío", async () => {
    const release = holdOrders();
    renderApp("/pedidos");

    await findStatus(LOADING);
    expect(screen.queryByText(NO_ORDERS)).toBeNull();
    release();
    await findStatus(NO_ORDERS);
  });

  test("al reintentar repite la consulta con los mismos filtros", async () => {
    setOrders(rosa, [buildOrder({ customerName: "Salud Paredes", status: "READY" }), buildOrder({ customerName: "Marta Quispe" })]);
    failOrders();
    const { user } = renderApp("/pedidos?status=READY");

    expect((await screen.findByRole("alert")).textContent).toBe(UNEXPECTED);
    expect(screen.getByRole("status").textContent).toBe("");
    server.resetHandlers();
    await user.click(await retryButton());

    await findStatus("1 pedido, página 1 de 1");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(customers()).toEqual(["Salud Paredes"]);
    expect(currentUrl()).toBe("/pedidos?status=READY");
  });

  test("al reintentar una lista ya vista, el error deja paso a la espera", async () => {
    setOrders(rosa, [buildOrder({ status: "READY" }), buildOrder()]);
    const { user } = renderApp("/pedidos");
    await findStatus("2 pedidos, página 1 de 1");
    await user.click(link("Listo"));
    await findStatus("1 pedido, página 1 de 1");
    failOrders();
    await user.click(link("Todos"));
    const retry = await retryButton();

    const release = holdOrders();
    await user.click(retry);
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
    release();
    await findStatus("2 pedidos, página 1 de 1");
  });

  test("una respuesta que no cumple el contrato es un error sin detalles técnicos", async () => {
    server.use(http.get("/api/orders", () => HttpResponse.json({ orders: [{ id: 1 }], total: "uno" })));
    renderApp("/pedidos");

    expect((await screen.findByRole("alert")).textContent).toBe(UNEXPECTED);
    expect(await retryButton()).toBeTruthy();
  });
});

describe("listado vacío", () => {
  test("un taller sin pedidos no ve la opción de quitar filtros", async () => {
    renderApp("/pedidos");

    await findStatus(NO_ORDERS);
    expect(screen.queryByRole("link", { name: "Quitar filtros" })).toBeNull();
    expect(screen.queryByRole("list", { name: "Pedidos" })).toBeNull();
  });

  test("sin coincidencias ofrece quitar los filtros", async () => {
    setOrders(rosa, buildOrders(2));
    const { user } = renderApp("/pedidos?status=READY&q=zzz");

    expect(await screen.findByText(NO_MATCHES)).toBeTruthy();
    expect(screen.queryByText(NO_ORDERS)).toBeNull();
    await user.click(link("Quitar filtros"));

    await findStatus("2 pedidos, página 1 de 1");
    expect(currentUrl()).toBe("/pedidos");
    expect(document.activeElement).toBe(resultsTitle());
  });

  test("al quitar los filtros muestra la carga, y no un vacío falso", async () => {
    setOrders(rosa, buildOrders(2));
    const { user } = renderApp("/pedidos?status=READY");
    await screen.findByText(NO_MATCHES);

    const release = holdOrders();
    await user.click(link("Quitar filtros"));
    await findStatus(LOADING);
    expect(screen.queryByText(NO_ORDERS)).toBeNull();
    release();
    await findStatus("2 pedidos, página 1 de 1");
  });
});

test("una página posterior a la última ofrece volver a la primera con los mismos filtros", async () => {
  setOrders(rosa, buildOrders(12, { status: "READY" }));
  const { user } = renderApp("/pedidos?status=READY&page=9");

  expect(await screen.findByText("Esta página de resultados no existe")).toBeTruthy();
  expect(screen.queryByText(NO_MATCHES)).toBeNull();
  await user.click(link("Volver a la primera página"));

  await findStatus("12 pedidos, página 1 de 2");
  expect(currentUrl()).toBe("/pedidos?status=READY");
  expect(document.activeElement).toBe(resultsTitle());
});

describe("navegación", () => {
  test("cambiar de estado vuelve a la página 1, conserva la búsqueda y crea historial", async () => {
    setOrders(rosa, [
      ...buildOrders(21, { customerName: "Salud Paredes" }),
      buildOrder({ customerName: "Salomé Rojas", status: "READY" }),
      buildOrder({ customerName: "Marta Quispe", status: "READY" }),
    ]);
    const { user } = renderApp("/pedidos?q=sal&page=3");
    await findStatus("22 pedidos, página 3 de 3");
    await user.click(link("Listo"));

    await findStatus("1 pedido, página 1 de 1");
    expect(currentUrl()).toBe("/pedidos?status=READY&q=sal");
    expect(customers()).toEqual(["Salomé Rojas"]);
    // Los filtros no desaparecen: el foco sigue en el que se eligió.
    expect(document.activeElement).toBe(link("Listo"));

    goBack();
    await findStatus("22 pedidos, página 3 de 3");
    expect(currentUrl()).toBe("/pedidos?q=sal&page=3");
  });

  test("cambiar de página conserva los filtros y crea historial", async () => {
    setOrders(rosa, [...buildOrders(21, { status: "READY" }), buildOrder()]);
    const { user } = renderApp("/pedidos?status=READY");
    await findStatus("21 pedidos, página 1 de 3");
    await user.click(link("Siguiente"));

    await findStatus("21 pedidos, página 2 de 3");
    expect(currentUrl()).toBe("/pedidos?status=READY&page=2");
    expect(link("Anterior").getAttribute("href")).toBe("/pedidos?status=READY");
    expect(link("Siguiente").getAttribute("href")).toBe("/pedidos?status=READY&page=3");

    goBack();
    await findStatus("21 pedidos, página 1 de 3");
    expect(currentUrl()).toBe("/pedidos?status=READY");
  });

  test.each([
    ["la primera página solo ofrece la siguiente", "/pedidos", 12, ["Siguiente"]],
    ["la última página solo ofrece la anterior", "/pedidos?page=2", 12, ["Anterior"]],
    ["una página única no ofrece ninguna", "/pedidos", 10, []],
  ])("%s", async (_case, url, count, expected) => {
    setOrders(rosa, buildOrders(count));
    renderApp(url);
    await screen.findByRole("list", { name: "Pedidos" });

    const links = screen.queryAllByRole("link", { name: /^(Anterior|Siguiente)$/ });
    expect(links.map((item) => item.textContent)).toEqual(expected);
  });

  test("«Atrás» y «Adelante» restauran los resultados y el filtro marcado", async () => {
    setOrders(rosa, [buildOrder({ customerName: "Marta Quispe" }), buildOrder({ customerName: "Salud Paredes", status: "READY" })]);
    const { user } = renderApp("/pedidos");
    await findStatus("2 pedidos, página 1 de 1");
    await user.click(link("Listo"));
    await waitFor(() => expect(customers()).toEqual(["Salud Paredes"]));

    goBack();
    await waitFor(() => expect(customers()).toEqual(["Marta Quispe", "Salud Paredes"]));
    expect(activeFilters()).toEqual(["Todos"]);

    act(() => window.history.forward());
    await waitFor(() => expect(customers()).toEqual(["Salud Paredes"]));
    expect(activeFilters()).toEqual(["Listo"]);
  });
});

describe("avisos y foco", () => {
  test("al cambiar de página con Enter, el foco pasa al título de los resultados y se anuncia la página", async () => {
    setOrders(rosa, buildOrders(12));
    const { user } = renderApp("/pedidos");
    await findStatus("12 pedidos, página 1 de 2");
    link("Siguiente").focus();
    await user.keyboard("{Enter}");

    expect(document.activeElement).toBe(resultsTitle());
    await findStatus("12 pedidos, página 2 de 2");
    expect(document.activeElement).toBe(resultsTitle());
  });

  test("al reintentar con Enter, el foco pasa al título de los resultados", async () => {
    setOrders(rosa, buildOrders(2));
    failOrders();
    const { user } = renderApp("/pedidos");
    (await retryButton()).focus();
    server.resetHandlers();
    await user.keyboard("{Enter}");

    await findStatus("2 pedidos, página 1 de 1");
    expect(document.activeElement).toBe(resultsTitle());
  });

  test("mientras llega la página nueva, la lista anterior queda marcada como en actualización", async () => {
    setOrders(rosa, buildOrders(12));
    const { user } = renderApp("/pedidos");
    await findStatus("12 pedidos, página 1 de 2");
    expect(list().getAttribute("aria-busy")).toBe("false");

    const release = holdOrders();
    await user.click(link("Siguiente"));
    await findStatus(LOADING);
    expect(list().getAttribute("aria-busy")).toBe("true");
    expect(customers()).toHaveLength(10);
    release();

    await findStatus("12 pedidos, página 2 de 2");
    expect(list().getAttribute("aria-busy")).toBe("false");
    expect(customers()).toEqual(["Cliente 11", "Cliente 12"]);
  });

  // Un lector de pantalla no repite un texto que no cambió. Con los resultados en memoria no hay
  // espera de por medio: el mensaje tiene que ser un elemento nuevo.
  test("anuncia los resultados aunque el mensaje sea igual al anterior", async () => {
    setOrders(rosa, [buildOrder({ customerName: "Marta Quispe" }), buildOrder({ customerName: "Salud Paredes", status: "READY" })]);
    const { user } = renderApp("/pedidos?status=PENDING");
    await findStatus("1 pedido, página 1 de 1");
    await user.click(link("Listo"));
    await waitFor(() => expect(customers()).toEqual(["Salud Paredes"]));
    await findStatus("1 pedido, página 1 de 1");

    const region = screen.getByRole("status");
    const previous = region.firstElementChild;
    await user.click(link("Pendiente"));
    await waitFor(() => expect(customers()).toEqual(["Marta Quispe"]));
    expect(screen.getByRole("status")).toBe(region);
    expect(region.textContent).toBe("1 pedido, página 1 de 1");
    expect(region.firstElementChild).not.toBe(previous);
  });
});

describe("sesión", () => {
  test("si venció, lleva al login y al entrar vuelve al filtro elegido", async () => {
    setOrders(rosa, [buildOrder(), buildOrder({ customerName: "Salud Paredes", status: "READY" })]);
    const { user } = renderApp("/pedidos");
    await findStatus("2 pedidos, página 1 de 1");
    setSession(null);
    await user.click(link("Listo"));
    await logIn(user);

    await waitFor(() => expect(customers()).toEqual(["Salud Paredes"]));
    expect(currentUrl()).toBe("/pedidos?status=READY");
    expect(activeFilters()).toEqual(["Listo"]);
  });

  test.each([
    ["cerró sesión", "Cerrar sesión"],
    ["dejó vencer la suya", "Todos"],
  ])("un taller no ve en ningún momento los pedidos de otro que %s", async (_case, exit) => {
    setOrders(rosa, [buildOrder({ customerName: "Clienta de Rosa", status: "READY" })]);
    setOrders(manuel, [buildOrder({ customerName: "Cliente de Manuel" })]);
    const { user } = renderApp("/pedidos");
    await waitFor(() => expect(customers()).toEqual(["Clienta de Rosa"]));
    await user.click(link("Listo"));
    await waitFor(() => expect(activeFilters()).toEqual(["Listo"]));
    await findStatus("1 pedido, página 1 de 1");

    // «Todos» ya está en memoria: al volver a pedirlo, la API responde 401.
    if (exit === "Todos") setSession(null);
    await user.click(screen.getByText(exit));
    await screen.findByLabelText("Correo");

    // Con la respuesta retenida, lo que se vea solo puede venir de la memoria.
    const release = holdOrders();
    await logIn(user, manuel);
    await screen.findByText(manuel.workshopName);
    await findStatus(LOADING);
    expect(screen.queryByText("Clienta de Rosa")).toBeNull();
    release();

    await waitFor(() => expect(customers()).toEqual(["Cliente de Manuel"]));
    expect(currentUrl()).toBe("/pedidos");
  });
});
