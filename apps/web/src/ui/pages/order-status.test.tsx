import type { OrderResponse } from "@sincro/schemas";
import { act, createEvent, fireEvent, screen, waitFor } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { buildOrder } from "../../testing/build-order";
import { findStatus } from "../../testing/find-status";
import { goOffline } from "../../testing/go-offline";
import { hold } from "../../testing/hold";
import { logIn } from "../../testing/log-in";
import { mockSaves } from "../../testing/mock-saves";
import { field, fill } from "../../testing/order-form-fields";
import { readSheet } from "../../testing/read-sheet";
import { recordAnnouncements } from "../../testing/record-announcements";
import { currentUrl, renderApp } from "../../testing/render-app";
import { returnToTab } from "../../testing/return-to-tab";
import { errorResponse, manuel, rosa, server, setOrders, setSession } from "../../testing/server";

const ORDER_PATH = "/api/orders/:id";
const STATUS_PATH = "/api/orders/:id/status";
const UNEXPECTED = "Ocurrió un error inesperado. Inténtalo de nuevo";
const FAILURE = `No pudimos pasar el pedido de Lucía Fernández a En corte. ${UNEXPECTED}`;

const findTitle = (name: string) => screen.findByRole("heading", { level: 1, name });
const findSheet = () => findTitle("Pedido de Lucía Fernández");
const link = (name: string) => screen.getByRole("link", { name });
const goBackToList = (user: UserEvent) => user.click(link("Volver a los pedidos"));

const advance = () => screen.getByRole("button", { name: /^Pasar a / });
const queryAdvance = () => screen.queryByRole("button", { name: /^Pasar a / });
// Pulsa el botón en un instante elegido, en milisegundos: así la prueba no depende de lo que tarde el equipo.
function pressAt(instant: number): void {
  const click = createEvent.click(advance());
  Object.defineProperty(click, "timeStamp", { value: instant });
  fireEvent(advance(), click);
}

// Como quien lee el botón antes de pulsarlo otra vez, sin esperar de verdad.
let lastInstant = Date.now();
function pressLater(): void {
  lastInstant += 1_000_000;
  pressAt(lastInstant);
}

const isLocked = () => advance().getAttribute("aria-disabled") === "true";

// Lo que se lee en la ficha o, con un solo pedido, en el listado.
const waitForStatus = (label: string) => waitFor(() => expect(readSheet()).toMatchObject({ Estado: label }));
const waitForUnlock = () => waitFor(() => expect(isLocked()).toBe(false));

const failures = () => [...document.querySelectorAll(".notice--error")].map(({ textContent }) => textContent);
const waitForFailure = (text: string) => waitFor(() => expect(failures()).toEqual([text]));

async function openOrder(fields: Partial<OrderResponse> = {}, listPath?: string) {
  const order = buildOrder(fields);
  setOrders(rosa, [order]);
  const app = renderApp(listPath ?? `/pedidos/${order.id}`);
  if (listPath) await app.user.click(await screen.findByRole("link", { name: "Lucía Fernández" }));
  await findSheet();
  return { ...app, order };
}

// Falla una vez el cambio de estado, con la respuesta habitual de un error interno.
const failOnce = () => mockSaves("patch", () => errorResponse(500, UNEXPECTED));

beforeEach(() => {
  setSession(rosa);
  // El equipo de quien desarrolla puede tener activado el modo prueba, y Vitest lee su .env.
  vi.stubEnv("VITE_TEST_MODE", undefined);
});

describe("avance al estado siguiente", () => {
  test("el estado nuevo aparece antes de que responda la API", async () => {
    const release = hold("patch", STATUS_PATH);
    const { user } = await openOrder();
    expect(advance().textContent).toBe("Pasar a En corte");
    await user.click(advance());

    // La respuesta sigue retenida.
    expect(readSheet()).toMatchObject({ Estado: "En corte" });
    expect(advance().textContent).toBe("Pasar a En prueba");
    expect(isLocked()).toBe(true);

    release();
    await waitForUnlock();
    expect(readSheet()).toMatchObject({ Estado: "En corte" });
    expect(failures()).toEqual([]);
  });

  test("envía el estado de destino y, al terminar, consulta otra vez el pedido", async () => {
    const changes = mockSaves("patch");
    const { user, order } = await openOrder();
    // Otra persona cambió la prenda mientras tanto: solo se sabe si se consulta otra vez.
    setOrders(rosa, [{ ...order, garment: "Vestido de gala" }]);
    await user.click(advance());

    await waitFor(() => expect(readSheet()).toMatchObject({ Prenda: "Vestido de gala", Estado: "En corte" }));
    expect(changes).toEqual([{ status: "CUTTING" }]);
  });

  test("una consulta que salió antes del cambio y llega después no tapa el estado nuevo", async () => {
    const { user, order } = await openOrder();
    server.use(http.get(ORDER_PATH, () => HttpResponse.json(order)));
    const releaseOld = hold("get", ORDER_PATH);
    await returnToTab();
    hold("patch", STATUS_PATH);
    await user.click(advance());
    await waitForStatus("En corte");

    releaseOld();
    // La red es falsa y responde en memoria: en este tiempo, la respuesta anterior ya se vería.
    await act(() => delay(50));
    expect(readSheet()).toMatchObject({ Estado: "En corte" });
  });

  test("con el teclado: Enter cambia el estado, que se anuncia, y el foco sigue en el botón", async () => {
    const { user } = await openOrder();
    const announcements = recordAnnouncements();
    await user.tab();
    expect(document.activeElement).toBe(advance());
    await user.keyboard("{Enter}");

    await waitForUnlock();
    expect(document.activeElement).toBe(advance());
    expect(announcements).toEqual(["En corte"]);
  });

  test("recorre el ciclo completo hasta entregarlo", async () => {
    await openOrder();
    for (const label of ["En corte", "En prueba", "Listo", "Entregado"]) {
      expect(advance().textContent).toBe(`Pasar a ${label}`);
      pressLater();
      await waitForStatus(label);
      if (label !== "Entregado") await waitForUnlock();
    }
    expect(queryAdvance()).toBeNull();
  });
});

describe("el cambio falla", () => {
  test("con un 500 vuelve al estado anterior y aparece el aviso", async () => {
    failOnce();
    const release = hold("patch", STATUS_PATH);
    const { user } = await openOrder();
    const announcements = recordAnnouncements();
    await user.click(advance());
    expect(readSheet()).toMatchObject({ Estado: "En corte" });
    expect(failures()).toEqual([]);

    // Con una red real, la consulta posterior llega después de revertir.
    const releaseOrder = hold("get", ORDER_PATH);
    release();
    await waitForStatus("Pendiente");
    releaseOrder();
    await waitForFailure(FAILURE);
    expect(readSheet()).toMatchObject({ Estado: "Pendiente", Prenda: "Vestido de novia" });
    expect(advance().textContent).toBe("Pasar a En corte");
    expect(announcements).toEqual(["En corte", "Pendiente", FAILURE]);
  });

  test("sin conexión vuelve al estado anterior y lo explica, con los demás datos a la vista", async () => {
    const { user } = await openOrder();
    goOffline();
    await user.click(advance());

    await waitForFailure(
      "No pudimos pasar el pedido de Lucía Fernández a En corte. No pudimos conectar con el servicio. Inténtalo de nuevo más tarde",
    );
    expect(readSheet()).toMatchObject({ Estado: "Pendiente", Prenda: "Vestido de novia" });
  });

  test("al reintentar, el aviso desaparece y el pedido avanza", async () => {
    failOnce();
    const { user } = await openOrder();
    await user.click(advance());
    await waitForFailure(FAILURE);
    await waitForUnlock();
    const release = hold("patch", STATUS_PATH);
    pressLater();

    expect(failures()).toEqual([]);
    await waitForStatus("En corte");
    release();
    await waitForUnlock();
    expect(readSheet()).toMatchObject({ Estado: "En corte" });
    expect(failures()).toEqual([]);
  });

  test("el mismo fallo dos veces se anuncia dos veces", async () => {
    mockSaves("patch", () => errorResponse(500, UNEXPECTED), () => errorResponse(500, UNEXPECTED));
    await openOrder();
    const announcements = recordAnnouncements();
    for (const times of [1, 2]) {
      pressLater();
      await waitFor(() => expect(announcements.filter((text) => text === FAILURE)).toHaveLength(times));
      await waitForUnlock();
    }
  });

  // La API guardó el cambio, pero la respuesta no llegó: decir que no se pudo sería falso.
  test("si solo se perdió la respuesta, queda el estado nuevo y no hay aviso", async () => {
    const { user, order } = await openOrder();
    server.use(
      http.patch(STATUS_PATH, () => {
        setOrders(rosa, [{ ...order, status: "CUTTING" }]);
        return HttpResponse.error();
      }),
    );
    await user.click(advance());

    await waitForStatus("En corte");
    await waitForUnlock();
    expect(readSheet()).toMatchObject({ Estado: "En corte" });
    expect(failures()).toEqual([]);
  });

  test("lleva el aviso a la vista, que puede estar más arriba que el botón", async () => {
    failOnce();
    const { user } = await openOrder();
    const scrolled: (string | null)[] = [];
    const scroll = vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(function (this: Element) {
      scrolled.push(this.textContent);
    });
    await user.click(advance());

    await waitForFailure(FAILURE);
    expect(scrolled).toEqual([FAILURE]);
    scroll.mockRestore();
  });

  test("una edición guardada durante el cambio no se pierde al volver al estado anterior", async () => {
    failOnce();
    const release = hold("patch", STATUS_PATH);
    const { user } = await openOrder();
    await user.click(advance());
    await user.click(link("Editar pedido"));
    await findTitle("Editar pedido");
    await fill(user, { Prenda: "Vestido de gala" });
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));
    await findSheet();
    // Con la consulta retenida, lo que muestre la ficha solo puede venir de la memoria.
    await waitFor(() => expect(readSheet()).toMatchObject({ Prenda: "Vestido de gala" }));
    const releaseOrder = hold("get", ORDER_PATH);
    release();

    await act(() => delay(50));
    expect(readSheet()).toMatchObject({ Estado: "Pendiente", Prenda: "Vestido de gala" });
    releaseOrder();
    await waitForFailure(FAILURE);
  });

  test("con la sesión vencida pide iniciarla, y vuelve a la ficha con el estado real y sin aviso", async () => {
    const { user, order } = await openOrder();
    setSession(null);
    await user.click(advance());
    await findTitle("Iniciar sesión");
    await logIn(user);

    await findSheet();
    expect(currentUrl()).toBe(`/pedidos/${order.id}`);
    expect(readSheet()).toMatchObject({ Estado: "Pendiente" });
    expect(failures()).toEqual([]);
  });
});

describe("el pedido ya había cambiado", () => {
  test.each([
    { real: "FITTING", label: "En prueba", next: "Pasar a Listo" },
    { real: "CUTTING", label: "En corte", next: "Pasar a En prueba" },
  ] as const)("con un 409 muestra el estado real, $label, y lo explica", async ({ real, label, next }) => {
    const { user, order } = await openOrder();
    setOrders(rosa, [{ ...order, status: real }]);
    const release = hold("get", ORDER_PATH);
    await user.click(advance());

    // Hasta conocer el estado real, avanzar otra vez sería avanzar a ciegas.
    await waitForStatus("Pendiente");
    expect(isLocked()).toBe(true);
    expect(failures()).toEqual([]);

    release();
    await waitForFailure(`El pedido de Lucía Fernández ya había cambiado. Su estado actual es ${label}`);
    expect(readSheet()).toMatchObject({ Estado: label });
    expect(advance().textContent).toBe(next);
    await waitForUnlock();
  });

  test("si no se puede consultar el estado real, lo dice y permite intentarlo otra vez", async () => {
    const { user, order } = await openOrder();
    setOrders(rosa, [{ ...order, status: "FITTING" }]);
    server.use(http.get(ORDER_PATH, () => errorResponse(500, UNEXPECTED), { once: true }));
    await user.click(advance());
    await waitForFailure(
      "El pedido de Lucía Fernández ya había cambiado, pero no pudimos consultar su estado actual. Inténtalo de nuevo",
    );
    await waitForUnlock();

    pressLater();
    await waitForFailure("El pedido de Lucía Fernández ya había cambiado. Su estado actual es En prueba");
  });

  test("si se eliminó en otra pestaña, la ficha dice que no existe", async () => {
    const { user } = await openOrder();
    setOrders(rosa, []);
    await user.click(advance());

    const title = await findTitle("No encontramos el pedido");
    expect(document.activeElement).toBe(title);
    expect(link("Volver a los pedidos")).toBeTruthy();
    // El título ya lo dice: el aviso lo repetiría.
    await act(() => delay(50));
    expect(failures()).toEqual([]);
  });

  test("si la ficha ya decía que no existe, el cambio que falla después no la trae de vuelta ni agrega un aviso", async () => {
    const release = hold("patch", STATUS_PATH);
    const { user } = await openOrder();
    await user.click(advance());
    setOrders(rosa, []);
    await returnToTab();
    await findTitle("No encontramos el pedido");
    // Con la consulta retenida, una ficha que reaparece se queda a la vista.
    const releaseOrder = hold("get", ORDER_PATH);
    release();
    await act(() => delay(50));
    expect(document.body.textContent).not.toContain("Lucía Fernández");
    releaseOrder();

    await act(() => delay(50));
    expect(screen.getByRole("heading", { level: 1, name: "No encontramos el pedido" })).toBeTruthy();
    expect(failures()).toEqual([]);
  });

  test("si se salió de la ficha y se volvió antes de la respuesta, tampoco agrega un aviso", async () => {
    const release = hold("patch", STATUS_PATH);
    const { user } = await openOrder({}, "/pedidos");
    hold("get");
    await user.click(advance());
    await goBackToList(user);
    setOrders(rosa, []);
    const releaseOrder = hold("get", ORDER_PATH);
    await user.click(await screen.findByRole("link", { name: "Lucía Fernández" }));
    await findSheet();
    release();
    await act(() => delay(50));
    releaseOrder();

    await findTitle("No encontramos el pedido");
    await act(() => delay(50));
    expect(failures()).toEqual([]);
  });
});

describe("un cambio a la vez", () => {
  test.each<[string, (user: UserEvent) => unknown]>([
    ["con doble clic", (user) => user.dblClick(advance())],
    ["con Enter repetido", (user) => user.keyboard("{Enter}{Enter}")],
    // React no llega a actualizar la pantalla entre uno y otro.
    [
      "en el mismo instante",
      () => {
        const button = advance();
        act(() => {
          button.click();
          button.click();
        });
      },
    ],
  ])("un avance repetido %s llega una sola vez a la API", async (_case, repeat) => {
    const release = hold("patch", STATUS_PATH);
    const changes = mockSaves("patch");
    const { user } = await openOrder();
    advance().focus();
    await repeat(user);
    await waitForStatus("En corte");
    expect(isLocked()).toBe(true);
    release();

    await waitForUnlock();
    expect(changes).toEqual([{ status: "CUTTING" }]);
    expect(readSheet()).toMatchObject({ Estado: "En corte" });
    expect(failures()).toEqual([]);
  });

  // La API responde antes de la segunda pulsación, y el botón ya ofrece el estado siguiente.
  test("dos pulsaciones seguidas cuentan como una, aunque la API ya haya respondido", async () => {
    const changes = mockSaves("patch");
    await openOrder();
    pressAt(1000);
    // El bloqueo tarda un instante en verse: sin esperar la petición, parecería que ya terminó.
    await waitFor(() => expect(changes).toHaveLength(1));
    await waitForUnlock();
    // Windows repite una tecla mantenida a los 500 ms, y un lector de pantalla puede entregarla como otro clic.
    pressAt(1600);
    // Se cuenta desde la última: a quien le tiembla la mano puede pulsar muchas veces.
    pressAt(2200);
    await act(() => delay(50));
    expect(changes).toEqual([{ status: "CUTTING" }]);
    expect(readSheet()).toMatchObject({ Estado: "En corte" });

    pressAt(2900);
    await waitForStatus("En prueba");
    await waitForUnlock();
    expect(changes).toEqual([{ status: "CUTTING" }, { status: "FITTING" }]);
  });

  test("al mantener Enter, el navegador no repite el clic", async () => {
    await openOrder();

    expect(fireEvent.keyDown(advance(), { key: "Enter", repeat: true })).toBe(false);
    expect(fireEvent.keyDown(advance(), { key: "Enter" })).toBe(true);
    // Tab también se repite, y debe seguir moviendo el foco.
    expect(fireEvent.keyDown(advance(), { key: "Tab", repeat: true })).toBe(true);
  });

  test("mientras espera, el botón conserva el foco", async () => {
    hold("patch", STATUS_PATH);
    const { user } = await openOrder();
    await user.click(advance());

    expect(isLocked()).toBe(true);
    expect(document.activeElement).toBe(advance());
  });

  test("al salir de la ficha y volver durante el cambio, el botón sigue bloqueado", async () => {
    const release = hold("patch", STATUS_PATH);
    const changes = mockSaves("patch");
    const { user } = await openOrder({}, "/pedidos");
    await user.click(advance());
    await goBackToList(user);
    await user.click(await screen.findByRole("link", { name: "Lucía Fernández" }));
    await findSheet();
    expect(isLocked()).toBe(true);
    await user.click(advance());
    release();

    await waitForUnlock();
    expect(readSheet()).toMatchObject({ Estado: "En corte" });
    expect(changes).toEqual([{ status: "CUTTING" }]);
  });
});

describe("pedido entregado", () => {
  test("al entregarlo desaparece el botón, y el foco pasa al título", async () => {
    const { user } = await openOrder({ status: "READY" });
    advance().focus();
    await user.keyboard("{Enter}");

    await waitForStatus("Entregado");
    expect(queryAdvance()).toBeNull();
    expect(document.activeElement).toBe(await findSheet());
  });

  test("si falla la entrega vuelve el botón con el aviso, y el foco sigue en el título", async () => {
    failOnce();
    const { user } = await openOrder({ status: "READY" });
    await user.click(advance());

    await waitForFailure(`No pudimos pasar el pedido de Lucía Fernández a Entregado. ${UNEXPECTED}`);
    expect(readSheet()).toMatchObject({ Estado: "Listo" });
    expect(advance().textContent).toBe("Pasar a Entregado");
    expect(document.activeElement).toBe(await findSheet());
  });

  test("si se entregó en otra pestaña y el foco está en otro control, no se mueve", async () => {
    const { order } = await openOrder({ status: "READY" });
    link("Editar pedido").focus();
    // React devuelve el foco si otro lo movió mientras actualizaba: mirar solo dónde termina no lo delataría,
    // y un lector de pantalla leería el salto.
    const title = vi.spyOn(await findSheet(), "focus");
    setOrders(rosa, [{ ...order, status: "DELIVERED" }]);
    await returnToTab();

    await waitForStatus("Entregado");
    expect(queryAdvance()).toBeNull();
    expect(document.activeElement).toBe(link("Editar pedido"));
    expect(title).not.toHaveBeenCalled();
  });
});

describe("el listado al volver", () => {
  // Con la respuesta retenida, lo que muestre el listado solo puede venir de la memoria.
  test("sin filtro de estado, el pedido ya aparece con el estado nuevo", async () => {
    const { user } = await openOrder({}, "/pedidos");
    await user.click(advance());
    await waitForUnlock();
    const release = hold("get");
    await goBackToList(user);

    await findTitle("Pedidos");
    expect(readSheet()).toMatchObject({ Cliente: "Lucía Fernández", Estado: "En corte" });
    release();
    await findStatus("1 pedido, página 1 de 1");
    expect(readSheet()).toMatchObject({ Estado: "En corte" });
  });

  test("filtrado por el estado anterior, el pedido ya no aparece ni se cuenta", async () => {
    const { user, order } = await openOrder({}, "/pedidos?status=PENDING");
    setOrders(rosa, [order, buildOrder({ customerName: "Marta Quispe" })]);
    await goBackToList(user);
    await findStatus("2 pedidos, página 1 de 1");
    await user.click(link("Lucía Fernández"));
    await findSheet();
    await user.click(advance());
    await waitForUnlock();
    const release = hold("get");
    await goBackToList(user);

    await findStatus("1 pedido, página 1 de 1");
    expect(screen.queryByText("Lucía Fernández")).toBeNull();
    release();
    await act(() => delay(50));
    expect(screen.queryByText("Lucía Fernández")).toBeNull();
    expect(link("Marta Quispe")).toBeTruthy();
  });

  test.each(["/pedidos", "/pedidos?status=PENDING"])("después de un fallo, el pedido sigue en %s con su estado", async (listPath) => {
    failOnce();
    const { user } = await openOrder({}, listPath);
    await user.click(advance());
    await waitForFailure(FAILURE);
    await waitForUnlock();
    hold("get");
    await goBackToList(user);

    await findTitle("Pedidos");
    expect(readSheet()).toMatchObject({ Cliente: "Lucía Fernández", Estado: "Pendiente" });
  });

  test("si fallan los cambios de un pedido, no se pierde el de otro que avanzó mientras tanto", async () => {
    const { user, order } = await openOrder({}, "/pedidos");
    const other = buildOrder({ customerName: "Marta Quispe" });
    setOrders(rosa, [order, other]);
    await goBackToList(user);
    await screen.findByRole("link", { name: "Marta Quispe" });
    let fail = (): void => undefined;
    const failed = new Promise<void>((resolve) => {
      fail = resolve;
    });
    server.use(
      http.patch(STATUS_PATH, async ({ params }) => {
        if (params.id !== order.id) return undefined;
        await failed;
        return errorResponse(500, UNEXPECTED);
      }),
    );
    // Con la respuesta retenida, lo que muestre el listado solo puede venir de la memoria.
    hold("get");
    await user.click(link("Lucía Fernández"));
    await findSheet();
    await user.click(advance());
    await goBackToList(user);
    await user.click(await screen.findByRole("link", { name: "Marta Quispe" }));
    await findTitle("Pedido de Marta Quispe");
    await user.click(advance());
    await waitForUnlock();
    await goBackToList(user);
    await findTitle("Pedidos");
    fail();

    await waitForFailure(FAILURE);
    const statuses = [...document.querySelectorAll(".order-list .status")].map(({ textContent }) => textContent);
    expect(statuses).toEqual(["Pendiente", "En corte"]);
  });

  test("con el cambio todavía en curso, termina con el estado de la API", async () => {
    const release = hold("patch", STATUS_PATH);
    const { user } = await openOrder({}, "/pedidos");
    await user.click(advance());
    await goBackToList(user);
    await findTitle("Pedidos");
    release();

    await waitForStatus("En corte");
  });
});

describe("el fallo llega después de salir de la ficha", () => {
  test("el aviso aparece en el listado, con el cliente, y el pedido vuelve a su estado", async () => {
    failOnce();
    const release = hold("patch", STATUS_PATH);
    const { user } = await openOrder({}, "/pedidos");
    await user.click(advance());
    await goBackToList(user);
    const title = await findTitle("Pedidos");
    const announcements = recordAnnouncements();
    release();

    await waitForFailure(FAILURE);
    expect(announcements).toContain(FAILURE);
    expect(document.activeElement).toBe(title);
    await waitForStatus("Pendiente");
  });

  // El pedido ya no está en pantalla: hay que consultarlo igual para saber su estado.
  test("con un 409, el aviso dice el estado real", async () => {
    const release = hold("patch", STATUS_PATH);
    const { user, order } = await openOrder({}, "/pedidos");
    setOrders(rosa, [{ ...order, status: "FITTING" }]);
    await user.click(advance());
    await goBackToList(user);
    await findTitle("Pedidos");
    release();

    await waitForFailure("El pedido de Lucía Fernández ya había cambiado. Su estado actual es En prueba");
    await waitForStatus("En prueba");
  });

  test("en un formulario a medio escribir, lo escrito, el foco y la posición no cambian", async () => {
    failOnce();
    const release = hold("patch", STATUS_PATH);
    const { user } = await openOrder({}, "/pedidos");
    await user.click(advance());
    await goBackToList(user);
    await user.click(await screen.findByRole("link", { name: "Nuevo pedido" }));
    await findTitle("Nuevo pedido");
    await fill(user, { Cliente: "Marta Quispe" });
    const scroll = vi.spyOn(Element.prototype, "scrollIntoView");
    release();

    await waitForFailure(FAILURE);
    expect(field("Cliente").value).toBe("Marta Quispe");
    expect(document.activeElement).toBe(field("Cliente"));
    expect(scroll).not.toHaveBeenCalled();
    scroll.mockRestore();
  });

  // La edición usa la misma consulta que la ficha, y el cambio la repite al terminar.
  test.each<[string, (() => Response)[], number, string[]]>([
    ["sale bien", [], 200, []],
    ["falla", [() => errorResponse(500, UNEXPECTED)], 200, [FAILURE]],
    ["falla y tampoco se puede consultar el pedido", [() => errorResponse(500, UNEXPECTED)], 500, [FAILURE]],
  ])("si el cambio %s con la edición del pedido a medio escribir, lo escrito y el foco se conservan", async (_case, responses, orderStatus, notices) => {
    const saves = mockSaves("put");
    mockSaves("patch", ...responses);
    const release = hold("patch", STATUS_PATH);
    const { user } = await openOrder();
    await user.click(advance());
    await user.click(link("Editar pedido"));
    await findTitle("Editar pedido");
    await fill(user, { Prenda: "Vestido de gala" });
    const input = field("Prenda");
    // Con una respuesta inmediata, React no llega a mostrar la espera, y la prueba no la vería.
    if (orderStatus === 500) server.use(http.get(ORDER_PATH, () => errorResponse(500, UNEXPECTED)));
    const releaseOrder = hold("get", ORDER_PATH);
    release();
    await act(() => delay(50));
    expect(document.contains(input)).toBe(true);
    releaseOrder();

    await waitFor(() => expect(failures()).toEqual(notices));
    expect(document.activeElement).toBe(input);
    expect(input.value).toBe("Vestido de gala");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));
    await waitFor(() => expect(saves).toMatchObject([{ garment: "Vestido de gala" }]));
  });

  test("si el pedido ya no existe, el aviso lo dice en la página que esté abierta", async () => {
    const release = hold("patch", STATUS_PATH);
    const { user } = await openOrder({}, "/pedidos");
    await user.click(advance());
    await goBackToList(user);
    await findTitle("Pedidos");
    setOrders(rosa, []);
    release();

    await waitForFailure("No pudimos pasar el pedido de Lucía Fernández a En corte. No encontramos el pedido");
  });

  test("el aviso desaparece al ir a otra página, y no con un filtro del listado", async () => {
    failOnce();
    const { user } = await openOrder({}, "/pedidos");
    const release = hold("patch", STATUS_PATH);
    await user.click(advance());
    await goBackToList(user);
    await findTitle("Pedidos");
    release();
    await waitForFailure(FAILURE);

    await user.click(link("Listo"));
    expect(currentUrl()).toBe("/pedidos?status=READY");
    expect(failures()).toEqual([FAILURE]);
    await user.click(link("Nuevo pedido"));
    await findTitle("Nuevo pedido");
    expect(failures()).toEqual([]);
  });

  test("si se cerró la sesión, el siguiente taller no ve el aviso ni los pedidos del anterior", async () => {
    setOrders(manuel, [buildOrder({ customerName: "Jorge Huamán" })]);
    failOnce();
    const release = hold("patch", STATUS_PATH);
    const { user, queryClient } = await openOrder({}, "/pedidos");
    await user.click(advance());
    await user.click(screen.getByRole("button", { name: "Cerrar sesión" }));
    await findTitle("Iniciar sesión");
    release();
    await act(() => delay(50));
    const memory = queryClient.getQueryCache().getAll().map((query) => query.state.data);
    expect(JSON.stringify(memory)).not.toContain("Lucía Fernández");

    hold("get");
    await logIn(user, manuel);
    await findTitle("Pedidos");
    expect(document.body.textContent).not.toContain("Lucía Fernández");
  });
});

describe("casilla para simular un fallo", () => {
  const checkbox = () => screen.getByRole<HTMLInputElement>("checkbox", { name: "Simular fallo del servidor" });

  // Los encabezados que recibe la API en cada cambio de estado.
  function recordHeaders(): (string | null)[] {
    const headers: (string | null)[] = [];
    server.use(
      http.patch(STATUS_PATH, ({ request }) => {
        headers.push(request.headers.get("X-Simulate-Failure"));
      }),
    );
    return headers;
  }

  test("en modo prueba, marcada provoca el fallo, y al desmarcarla el pedido avanza", async () => {
    vi.stubEnv("VITE_TEST_MODE", "true");
    const headers = recordHeaders();
    const { user } = await openOrder();
    expect(checkbox().checked).toBe(false);
    await user.click(checkbox());
    await user.click(advance());
    await waitForFailure(FAILURE);
    await waitForUnlock();
    expect(readSheet()).toMatchObject({ Estado: "Pendiente" });

    expect(checkbox().checked).toBe(true);
    await user.click(checkbox());
    pressLater();
    await waitForStatus("En corte");
    await waitForUnlock();
    expect(headers).toEqual(["1", null]);
  });

  test("un pedido entregado no la muestra", async () => {
    vi.stubEnv("VITE_TEST_MODE", "true");
    await openOrder({ status: "DELIVERED" });
    expect(screen.queryByRole("checkbox")).toBeNull();
  });

  test.each([undefined, "false", "1"])("con VITE_TEST_MODE en %s no aparece, y la petición va sin el encabezado", async (value) => {
    vi.stubEnv("VITE_TEST_MODE", value);
    const headers = recordHeaders();
    const { user } = await openOrder();
    expect(screen.queryByRole("checkbox")).toBeNull();
    await user.click(advance());

    await waitForUnlock();
    expect(headers).toEqual([null]);
  });
});
