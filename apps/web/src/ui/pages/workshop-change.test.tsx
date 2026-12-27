import { screen, waitFor } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { buildOrder } from "../../testing/build-order";
import { mockSaves } from "../../testing/mock-saves";
import { field, fill, written } from "../../testing/order-form-fields";
import { currentUrl, reloadApp, renderApp } from "../../testing/render-app";
import { returnToTab } from "../../testing/return-to-tab";
import { errorResponse, manuel, rosa, server, setOrders, setSession } from "../../testing/server";

const CHANGED = "Cambió el taller de la sesión";
const NO_CONNECTION = "No pudimos conectar con el servicio. Inténtalo de nuevo más tarde";

const ORDER = buildOrder({ customerName: "Lucía Fernández" });
const FORM_URL = `/pedidos/${ORDER.id}/editar`;

const COMPLETE = {
  Cliente: "Lucía Fernández",
  Teléfono: "900000004",
  Prenda: "Vestido de novia",
  "Fecha de entrega": "2026-12-25",
  "Total en soles": "350.5",
  "Adelanto en soles": "100",
};

const findTitle = (name: string) => screen.findByRole("heading", { level: 1, name });
const button = (name: string) => screen.getByRole("button", { name });

async function openNewForm() {
  const app = renderApp("/pedidos/nuevo");
  await findTitle("Nuevo pedido");
  await fill(app.user, COMPLETE);
  return app;
}

async function openEditForm() {
  const app = renderApp(FORM_URL);
  await findTitle("Editar pedido");
  await fill(app.user, { Prenda: "Vestido de gala" });
  return app;
}

async function expectChanged(): Promise<void> {
  const title = await findTitle(CHANGED);
  expect(document.activeElement).toBe(title);
  expect(screen.getByText("Sastrería Manuel inició sesión en otra pestaña. Lo que no se había guardado aquí se descartó.")).toBeTruthy();
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(document.body.textContent).not.toMatch(/Taller Rosa|Lucía Fernández/);
}

beforeEach(() => {
  setSession(rosa);
  setOrders(rosa, [ORDER]);
  setOrders(manuel, [buildOrder({ customerName: "Jorge Huamán" })]);
});

describe("otro taller inicia sesión en otra pestaña", () => {
  test.each([
    ["el formulario de un pedido nuevo", "/pedidos/nuevo", "Nuevo pedido"],
    ["la edición", FORM_URL, "Editar pedido"],
    ["la ficha", `/pedidos/${ORDER.id}`, "Pedido de Lucía Fernández"],
    ["el listado", "/pedidos", "Pedidos"],
  ])("con %s a la vista, al volver a la pestaña un aviso reemplaza los datos del anterior, que salen de la memoria", async (_case, url, title) => {
    const { queryClient } = renderApp(url);
    await findTitle(title);
    setSession(manuel);
    await returnToTab();

    await expectChanged();
    expect(document.title).toBe(`${CHANGED} | Sincro Taller`);
    // La página que estaba a la vista puede consultar otra vez antes de irse, ya con la sesión nueva.
    const memory = queryClient.getQueryCache().getAll().map((query) => query.state.data);
    expect(memory).toContainEqual(manuel);
    expect(JSON.stringify(memory)).not.toMatch(/Taller Rosa|Lucía Fernández/);
  });

  test("el aviso lleva a los pedidos del que entró", async () => {
    await openNewForm();
    setSession(manuel);
    await returnToTab();
    await expectChanged();
    expect(screen.getByRole<HTMLAnchorElement>("link", { name: "Ir a los pedidos" }).pathname).toBe("/pedidos");

    // El enlace recarga la página, que jsdom no sabe hacer.
    window.history.pushState(null, "", "/pedidos");
    reloadApp();
    expect(await screen.findByRole("link", { name: "Jorge Huamán" })).toBeTruthy();
    expect(screen.getByText("Sastrería Manuel")).toBeTruthy();
    expect(screen.queryByText("Lucía Fernández")).toBeNull();
  });

  // Con dos ventanas a la vista, nadie vuelve a la pestaña: solo queda comprobarlo al guardar.
  test.each([
    ["un pedido nuevo", "post", openNewForm, "Crear pedido"],
    ["una edición", "put", openEditForm, "Guardar cambios"],
  ] as const)("guardar %s sin haber vuelto a la pestaña no llega a la API", async (_case, method, openForm, submit) => {
    const saves = mockSaves(method);
    const { user } = await openForm();
    setSession(manuel);
    await user.click(button(submit));

    await expectChanged();
    expect(saves).toEqual([]);
  });

  test("cambiar el estado sin haber vuelto a la pestaña no llega a la API, y sus datos salen de la memoria", async () => {
    const changes = mockSaves("patch");
    const { user, queryClient } = renderApp(`/pedidos/${ORDER.id}`);
    await findTitle("Pedido de Lucía Fernández");
    setSession(manuel);
    await user.click(button("Pasar a En corte"));

    await expectChanged();
    expect(changes).toEqual([]);
    const memory = queryClient.getQueryCache().getAll().map((query) => query.state.data);
    expect(JSON.stringify(memory)).not.toMatch(/Taller Rosa|Lucía Fernández/);
  });

  test("eliminar sin haber vuelto a la pestaña no llega a la API, y el diálogo desaparece con la ficha", async () => {
    const deletions = vi.fn();
    server.use(http.delete("/api/orders/:id", () => deletions()));
    const { user, queryClient } = renderApp(`/pedidos/${ORDER.id}`);
    await findTitle("Pedido de Lucía Fernández");
    await user.click(button("Eliminar pedido"));
    setSession(manuel);
    await user.click(button("Sí, eliminar"));

    await expectChanged();
    expect(deletions).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
    const memory = queryClient.getQueryCache().getAll().map((query) => query.state.data);
    expect(JSON.stringify(memory)).not.toMatch(/Taller Rosa|Lucía Fernández/);
  });
});

describe("vuelve el primer taller", () => {
  // El cambio que no llegó a enviarse no debe dejar bloqueada la ficha.
  async function openAndSwitch(press: (user: UserEvent) => Promise<void>) {
    const { user } = renderApp(`/pedidos/${ORDER.id}`);
    await findTitle("Pedido de Lucía Fernández");
    setSession(manuel);
    await press(user);
    await expectChanged();
    setSession(rosa);
    await returnToTab();
    await findTitle("Pedido de Lucía Fernández");
    return user;
  }

  test("después de intentar avanzar el estado, se puede avanzar sin recargar", async () => {
    const changes = mockSaves("patch");
    const user = await openAndSwitch((user) => user.click(button("Pasar a En corte")));
    await user.click(button("Pasar a En corte"));

    expect(await screen.findByRole("button", { name: "Pasar a En prueba" })).toBeTruthy();
    await waitFor(() => expect(changes).toEqual([{ status: "CUTTING" }]));
  });

  test("después de intentar eliminar el pedido, se puede eliminar sin recargar", async () => {
    const user = await openAndSwitch(async (user) => {
      await user.click(button("Eliminar pedido"));
      await user.click(button("Sí, eliminar"));
    });
    await user.click(button("Eliminar pedido"));
    expect(screen.queryByText("Eliminando…")).toBeNull();
    await user.click(button("Sí, eliminar"));

    await findTitle("Pedidos");
    expect(screen.getByText("Pedido eliminado")).toBeTruthy();
  });
});

describe("el mismo taller", () => {
  test("si su sesión vence, al volver a la pestaña lo escrito sigue ahí, y se guarda después de iniciarla otra vez", async () => {
    const saves = mockSaves("post");
    const { user } = await openNewForm();
    setSession(null);
    await returnToTab();
    expect(currentUrl()).toBe("/pedidos/nuevo");
    expect(written()).toEqual(COMPLETE);

    setSession(rosa);
    await returnToTab();
    expect(written()).toEqual(COMPLETE);
    await user.click(button("Crear pedido"));
    await findTitle("Pedido de Lucía Fernández");
    expect(saves).toHaveLength(1);
  });
});

describe("no se pudo comprobar el taller", () => {
  test("al volver a la pestaña, lo escrito y el foco siguen donde estaban", async () => {
    const { user } = await openNewForm();
    await user.click(field("Prenda"));
    server.use(http.get("/api/auth/me", () => errorResponse(500, "Ocurrió un error inesperado. Inténtalo de nuevo")));
    await returnToTab();

    expect(written()).toEqual(COMPLETE);
    expect(document.activeElement).toBe(field("Prenda"));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  test.each<[string, string, (user: UserEvent) => Promise<void>, string]>([
    ["cambiar el estado", "PATCH", (user) => user.click(button("Pasar a En corte")), "No pudimos pasar el pedido de Lucía Fernández a En corte."],
    [
      "eliminar",
      "DELETE",
      async (user) => {
        await user.click(button("Eliminar pedido"));
        await user.click(button("Sí, eliminar"));
      },
      "No pudimos eliminar el pedido.",
    ],
  ])("al %s muestra el motivo, sin enviarlo", async (_case, method, press, failure) => {
    const sent = vi.fn();
    server.use(http.all("/api/orders/*", ({ request }) => void (request.method === method && sent())));
    const { user } = renderApp(`/pedidos/${ORDER.id}`);
    await findTitle("Pedido de Lucía Fernández");
    // Solo falla la comprobación: el resto de la API responde.
    server.use(http.get("/api/auth/me", () => HttpResponse.error()));
    await press(user);

    expect(await screen.findByText(`${failure} ${NO_CONNECTION}`)).toBeTruthy();
    expect(sent).not.toHaveBeenCalled();
  });

  test.each([
    ["un pedido nuevo", "post", openNewForm, "Crear pedido"],
    ["una edición", "put", openEditForm, "Guardar cambios"],
  ] as const)("al guardar %s muestra el motivo, sin enviarlo ni pedir que se busque", async (_case, method, openForm, submit) => {
    const saves = mockSaves(method);
    const { user } = await openForm();
    const before = written();
    server.use(http.get("/api/auth/me", () => HttpResponse.error()));
    await user.click(button(submit));

    expect((await screen.findByRole("alert")).textContent).toBe(NO_CONNECTION);
    expect(saves).toEqual([]);
    expect(written()).toEqual(before);

    server.use(http.get("/api/auth/me", () => HttpResponse.json(rosa)));
    await user.click(button(submit));
    await findTitle("Pedido de Lucía Fernández");
    expect(saves).toHaveLength(1);
  });
});
