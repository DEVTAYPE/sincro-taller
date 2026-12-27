import { act, screen, waitFor } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { beforeEach, describe, expect, onTestFinished, test, vi } from "vitest";
import { buildOrder } from "../../testing/build-order";
import { findStatus } from "../../testing/find-status";
import { hold } from "../../testing/hold";
import { mockSaves } from "../../testing/mock-saves";
import { balance, errors, field, fill, written } from "../../testing/order-form-fields";
import { readSheet } from "../../testing/read-sheet";
import { currentUrl, renderApp } from "../../testing/render-app";
import { returnToTab } from "../../testing/return-to-tab";
import { errorResponse, manuel, rosa, server, setOrders, setSession } from "../../testing/server";

const ORDER_PATH = "/api/orders/:id";
const LOADING = "Cargando el pedido…";
const UNEXPECTED = "Ocurrió un error inesperado. Inténtalo de nuevo";
const NOT_FOUND = "No encontramos el pedido";

const ORDER = buildOrder({ totalCents: 35050, depositCents: 5, balanceCents: 35045 });
const SHEET_URL = `/pedidos/${ORDER.id}`;
const FORM_URL = `${SHEET_URL}/editar`;

// Lo que muestran los campos de ese pedido.
const WRITTEN = {
  Cliente: "Lucía Fernández",
  Teléfono: "900000004",
  Prenda: "Vestido de novia",
  "Fecha de entrega": "2026-12-25",
  Busto: "88",
  Cintura: "68.5",
  "Total en soles": "350.50",
  "Adelanto en soles": "0.05",
  "Notas (opcional)": "Traerá los zapatos a la primera prueba.",
};

// Lo que recibe la API si se guarda sin cambiar nada.
const UNCHANGED = {
  customerName: "Lucía Fernández",
  customerPhone: "900000004",
  garment: "Vestido de novia",
  measurements: { bust: 88, waist: 68.5 },
  dueDate: "2026-12-25",
  total: "350.50",
  deposit: "0.05",
  notes: "Traerá los zapatos a la primera prueba.",
};

const submit = () => screen.getByRole("button", { name: "Guardar cambios" });
const link = (name: string) => screen.getByRole<HTMLAnchorElement>("link", { name });
const findTitle = (name: string) => screen.findByRole("heading", { level: 1, name });
const findSheet = () => findTitle("Pedido de Lucía Fernández");
const findForm = () => findTitle("Editar pedido");
const isFormVisible = () => screen.queryByLabelText("Cliente") !== null;

async function openForm() {
  const app = renderApp(FORM_URL);
  await findForm();
  return app;
}

// La ficha deja el pedido en memoria.
async function openSheet() {
  const app = renderApp(SHEET_URL);
  await findSheet();
  return app;
}

const openFormFromSheet = (user: UserEvent) => user.click(link("Editar pedido"));

const mockUpdates = (...responses: (() => Response)[]) => mockSaves("put", ...responses);

// Falla las consultas del pedido y las cuenta.
function failOrder() {
  const handler = vi.fn(() => errorResponse(500, UNEXPECTED));
  server.use(http.get(ORDER_PATH, () => handler()));
  return handler;
}

// Anota cada título que llega a verse, aunque dure un instante. La carga no tiene: es un texto vacío.
function recordTitles(): string[] {
  const readTitle = () => document.querySelector("h1")?.textContent ?? "";
  const titles = [readTitle()];
  const observer = new MutationObserver(() => {
    if (readTitle() !== titles.at(-1)) titles.push(readTitle());
  });
  observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  onTestFinished(() => observer.disconnect());
  return titles;
}

beforeEach(() => {
  setSession(rosa);
  setOrders(rosa, [ORDER]);
});

describe("el formulario con los datos del pedido", () => {
  test("muestra sus datos, los importes en soles con dos decimales y el saldo", async () => {
    await openForm();

    expect(written()).toEqual(WRITTEN);
    expect(balance()).toBe("Saldo: S/\u00a0350.45");
  });

  test("mientras la respuesta no llega muestra la carga, sin el formulario", async () => {
    const release = hold("get", ORDER_PATH);
    renderApp(FORM_URL);

    await findStatus(LOADING);
    expect(isFormVisible()).toBe(false);
    release();
    await findForm();
    expect(isFormVisible()).toBe(true);
  });

  test.each<[string, () => Promise<UserEvent>]>([
    [
      "al abrirlo desde su dirección",
      async () => {
        failOrder();
        return renderApp(FORM_URL).user;
      },
    ],
    // Con datos en memoria, el error de la consulta no se borra hasta que llega la respuesta: sin
    // tenerlo en cuenta, «Reintentar» no cambiaría nada en la pantalla.
    [
      "con el pedido ya en memoria",
      async () => {
        const { user } = await openSheet();
        failOrder();
        await openFormFromSheet(user);
        return user;
      },
    ],
  ])("si la consulta falla %s, avisa sin mostrarlo, y al reintentar aparece con el foco en el título", async (_case, openAndFail) => {
    const user = await openAndFail();
    expect((await screen.findByRole("alert")).textContent).toBe(UNEXPECTED);
    expect(isFormVisible()).toBe(false);

    server.resetHandlers();
    const release = hold("get", ORDER_PATH);
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    await findStatus(LOADING);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(isFormVisible()).toBe(false);

    release();
    const title = await findForm();
    expect(document.activeElement).toBe(title);
    expect(written()).toEqual(WRITTEN);
  });

  test.each([
    ["inexistente", crypto.randomUUID()],
    ["de otro taller", "00000000-0000-4000-9000-000000000016"],
  ])("un pedido %s no se encuentra, y solo se puede volver al listado", async (_case, id) => {
    setOrders(manuel, [buildOrder({ id: "00000000-0000-4000-9000-000000000016" })]);
    renderApp(`/pedidos/${id}/editar`);

    const title = await findTitle(NOT_FOUND);
    expect(document.activeElement).toBe(title);
    expect(link("Volver a los pedidos").pathname).toBe("/pedidos");
    expect(screen.queryByRole("button", { name: "Reintentar" })).toBeNull();
    expect(isFormVisible()).toBe(false);
  });

  // Los campos no se actualizan después de aparecer: con los datos anteriores, guardar desharía el
  // cambio de la otra pestaña.
  test("si el pedido cambió en otra pestaña, espera los datos nuevos sin mostrar los anteriores", async () => {
    const { user } = await openSheet();
    setOrders(rosa, [{ ...ORDER, garment: "Vestido de gala" }]);
    const release = hold("get", ORDER_PATH);
    await openFormFromSheet(user);

    await findStatus(LOADING);
    expect(isFormVisible()).toBe(false);
    release();
    await findForm();
    expect(field("Prenda").value).toBe("Vestido de gala");
  });
});

describe("salto a la edición de otro pedido", () => {
  test("muestra los datos del otro, sin lo escrito en el primero", async () => {
    const other = buildOrder({ customerName: "Marta Quispe", garment: "Blusa" });
    setOrders(rosa, [ORDER, other]);
    window.history.pushState(null, "", `/pedidos/${other.id}/editar`);
    const { user } = await openForm();
    await fill(user, { Prenda: "Vestido de gala" });
    act(() => window.history.back());

    await waitFor(() => expect(written()).toMatchObject({ Cliente: "Marta Quispe", Prenda: "Blusa" }));
  });
});

describe("guardar los cambios", () => {
  test("al cambiar solo la prenda, la API recibe los demás datos como estaban", async () => {
    const updates = mockUpdates();
    const { user } = await openForm();
    await fill(user, { Prenda: "Vestido de gala" });
    await user.click(submit());

    await findSheet();
    expect(updates).toEqual([{ ...UNCHANGED, garment: "Vestido de gala" }]);
  });

  test("al vaciar una medida, la API recibe solo las demás", async () => {
    const updates = mockUpdates();
    const { user } = await openForm();
    await user.clear(field("Busto"));
    await user.click(submit());

    await findSheet();
    expect(updates).toEqual([{ ...UNCHANGED, measurements: { waist: 68.5 } }]);
    expect(readSheet()).not.toHaveProperty("Busto");
  });

  test("muestra la ficha con un aviso y los datos nuevos, sin carga ni datos anteriores", async () => {
    const { user } = await openForm();
    await fill(user, { Cliente: "Marta Quispe", "Adelanto en soles": "100.50" });
    // Con la respuesta retenida, lo que muestre la ficha solo puede venir de la memoria.
    hold("get", ORDER_PATH);
    const titles = recordTitles();
    await user.click(submit());

    const title = await findTitle("Pedido de Marta Quispe");
    expect(document.activeElement).toBe(title);
    expect(currentUrl()).toBe(SHEET_URL);
    expect(screen.getByText("Cambios guardados")).toBeTruthy();
    expect(readSheet()).toMatchObject({ Cliente: "Marta Quispe", Adelanto: "S/\u00a0100.50", Saldo: "S/\u00a0250.00" });
    expect(titles).toEqual(["Editar pedido", "Pedido de Marta Quispe"]);
  });

  test("el listado muestra los datos nuevos, y en ningún momento los anteriores", async () => {
    const { user } = renderApp("/pedidos");
    await user.click(await screen.findByRole("link", { name: "Lucía Fernández" }));
    await findSheet();
    await openFormFromSheet(user);
    await findForm();
    await fill(user, { Cliente: "Marta Quispe" });
    await user.click(submit());
    await findTitle("Pedido de Marta Quispe");

    const release = hold("get");
    await user.click(link("Volver a los pedidos"));
    await findStatus("Cargando pedidos…");
    expect(screen.queryByText("Lucía Fernández")).toBeNull();
    release();
    await findStatus("1 pedido, página 1 de 1");
    expect(link("Marta Quispe")).toBeTruthy();
  });

  test("un error 400 de la API aparece en su campo, con el foco y sin perder lo escrito", async () => {
    const message = "Ingresa un teléfono de 6 a 15 dígitos, separados solo por un espacio o un guion";
    mockUpdates(() => errorResponse(400, "Revisa los datos ingresados", { customerPhone: message }));
    const { user } = await openForm();
    await fill(user, { Prenda: "Vestido de gala" });
    await user.click(submit());

    await waitFor(() => expect(errors()).toEqual({ Teléfono: message }));
    expect(document.activeElement).toBe(field("Teléfono"));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(written()).toEqual({ ...WRITTEN, Prenda: "Vestido de gala" });
  });

  test.each([
    ["la API responde 500", () => errorResponse(500, UNEXPECTED), UNEXPECTED],
    ["el pedido ya no existe", () => errorResponse(404, NOT_FOUND), NOT_FOUND],
    ["no hay conexión", () => HttpResponse.error(), "No pudimos conectar con el servicio. Inténtalo de nuevo más tarde"],
  ])("si %s, avisa, conserva lo escrito y permite enviar otra vez", async (_case, respond, message) => {
    const updates = mockUpdates(respond);
    const { user } = await openForm();
    await fill(user, { Prenda: "Vestido de gala" });
    await user.click(submit());

    // El aviso completo. No ofrece buscar el pedido, como al crear: repetir una edición no lo duplica.
    expect((await screen.findByRole("alert")).textContent).toBe(message);
    expect(currentUrl()).toBe(FORM_URL);
    expect(written()).toEqual({ ...WRITTEN, Prenda: "Vestido de gala" });
    await user.click(submit());

    await findSheet();
    expect(updates).toHaveLength(2);
    expect(updates[1]).toEqual(updates[0]);
    expect(readSheet()).toMatchObject({ Prenda: "Vestido de gala" });
  });

  test("volver a la pestaña no consulta otra vez el pedido ni borra lo escrito", async () => {
    const { user } = await openForm();
    await fill(user, { Prenda: "Vestido de gala" });
    const refetch = failOrder();
    await returnToTab();

    expect(refetch).not.toHaveBeenCalled();
    expect(field("Prenda").value).toBe("Vestido de gala");
    expect(document.activeElement).toBe(field("Prenda"));
  });

  test("un doble clic llega una sola vez a la API", async () => {
    const release = hold("put", ORDER_PATH);
    const updates = mockUpdates();
    const { user } = await openForm();
    await user.dblClick(submit());

    await findStatus("Guardando…");
    release();
    await findSheet();
    expect(updates).toHaveLength(1);
  });
});

describe("cancelar", () => {
  test("muestra la ficha con los datos sin cambiar, y la API no recibe nada", async () => {
    const updates = mockUpdates();
    const { user } = await openForm();
    await fill(user, { Prenda: "Vestido de gala" });
    await user.click(link("Cancelar"));

    await findSheet();
    expect(currentUrl()).toBe(SHEET_URL);
    expect(readSheet()).toMatchObject({ Prenda: "Vestido de novia" });
    expect(updates).toEqual([]);
  });

  // La petición ya salió y no se detiene: la ficha no puede ocultar que los cambios se guardaron.
  test("durante el envío, la ficha muestra lo guardado aunque luego llegue una respuesta anterior", async () => {
    const releaseUpdate = hold("put", ORDER_PATH);
    const { user } = await openForm();
    await fill(user, { Prenda: "Vestido de gala" });
    await user.click(submit());
    // La API atiende la consulta de la ficha antes de guardar los cambios, pero responde después.
    server.use(http.get(ORDER_PATH, () => HttpResponse.json(ORDER)));
    const releaseSheet = hold("get", ORDER_PATH);
    await user.click(link("Cancelar"));
    await findSheet();
    expect(readSheet()).toMatchObject({ Prenda: "Vestido de novia" });

    releaseUpdate();
    await waitFor(() => expect(readSheet()).toMatchObject({ Prenda: "Vestido de gala" }));
    releaseSheet();
    // La red es falsa y responde en memoria: en este tiempo, la respuesta anterior ya se vería.
    await act(() => delay(50));
    expect(readSheet()).toMatchObject({ Prenda: "Vestido de gala" });
  });
});
