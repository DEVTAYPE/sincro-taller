import { act, screen, waitFor } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { beforeEach, describe, expect, test } from "vitest";
import { buildOrder, buildOrders } from "../../testing/build-order";
import { findStatus } from "../../testing/find-status";
import { goOffline } from "../../testing/go-offline";
import { hold } from "../../testing/hold";
import { logIn } from "../../testing/log-in";
import { readSheet } from "../../testing/read-sheet";
import { recordAnnouncements } from "../../testing/record-announcements";
import { currentUrl, renderApp } from "../../testing/render-app";
import { errorResponse, rosa, server, setOrders, setSession } from "../../testing/server";

const ORDER_PATH = "/api/orders/:id";
const UNEXPECTED = "Ocurrió un error inesperado. Inténtalo de nuevo";
const FAILURE = `No pudimos eliminar el pedido. ${UNEXPECTED}`;
const NOT_FOUND = "No encontramos el pedido";

const findTitle = (name: string) => screen.findByRole("heading", { level: 1, name });
const findSheet = () => findTitle("Pedido de Lucía Fernández");
const button = (name: string) => screen.getByRole("button", { name });
const openDialog = (user: UserEvent) => user.click(button("Eliminar pedido"));
const confirm = () => button("Sí, eliminar");
const queryDialog = () => screen.queryByRole("dialog");

const failures = () => screen.queryAllByRole("alert").map(({ textContent }) => textContent);
const waitForFailure = (text: string) => waitFor(() => expect(failures()).toEqual([text]));

const failDeletion = () => server.use(http.delete(ORDER_PATH, () => errorResponse(500, UNEXPECTED), { once: true }));

// Todo lo que recibe la API desde este momento.
function recordRequests(): string[] {
  const requests: string[] = [];
  server.use(
    http.all("/api/*", ({ request }) => {
      requests.push(`${request.method} ${new URL(request.url).pathname}`);
    }),
  );
  return requests;
}

async function openOrder(listPath?: string) {
  const order = buildOrder();
  setOrders(rosa, [order, buildOrder({ customerName: "Marta Quispe" })]);
  const app = renderApp(listPath ?? `/pedidos/${order.id}`);
  if (listPath) await app.user.click(await screen.findByRole("link", { name: "Lucía Fernández" }));
  await findSheet();
  return { ...app, order };
}

beforeEach(() => setSession(rosa));

describe("confirmación", () => {
  test("se abre un diálogo que nombra al cliente, con el foco en «Cancelar», y la API no recibe nada", async () => {
    const { user } = await openOrder();
    expect(queryDialog()).toBeNull();
    const requests = recordRequests();
    await openDialog(user);

    const description =
      "Se eliminará el pedido de Lucía Fernández y su enlace de seguimiento dejará de funcionar. No se puede deshacer";
    expect(screen.getByRole("dialog", { name: "¿Eliminar este pedido?", description })).toBeTruthy();
    expect(document.activeElement).toBe(button("Cancelar"));
    expect(requests).toEqual([]);
  });

  test.each<[string, (user: UserEvent) => unknown]>([
    ["con el botón", (user) => user.click(button("Cancelar"))],
    ["con Escape", (user) => user.keyboard("{Escape}")],
    // El primer Enter abrió el diálogo: repetirlo sin querer no debe eliminar.
    ["con un Enter repetido", (user) => user.keyboard("{Enter}")],
  ])("cancelar %s lo cierra sin eliminar nada, y el foco vuelve al botón", async (_case, cancel) => {
    const { user } = await openOrder();
    const requests = recordRequests();
    button("Eliminar pedido").focus();
    await user.keyboard("{Enter}");
    expect(queryDialog()).toBeTruthy();
    await cancel(user);

    expect(queryDialog()).toBeNull();
    expect(document.activeElement).toBe(button("Eliminar pedido"));
    expect(requests).toEqual([]);
    expect(readSheet()).toMatchObject({ Prenda: "Vestido de novia" });
  });
});

describe("mientras la API no responde", () => {
  test("el diálogo sigue abierto y dice que está eliminando, con el pedido todavía a la vista", async () => {
    hold("delete", ORDER_PATH);
    const { user } = await openOrder();
    await openDialog(user);
    const announcements = recordAnnouncements();
    await user.click(confirm());

    await findStatus("Eliminando…");
    expect(announcements).toEqual(["Eliminando…"]);
    expect(queryDialog()).toBeTruthy();
    expect(document.activeElement).toBe(confirm());
    expect(confirm().getAttribute("aria-disabled")).toBe("true");
    // Con él, el navegador no cierra el diálogo por más veces que se pulse Escape.
    expect(queryDialog()?.getAttribute("closedby")).toBe("none");
    expect(readSheet()).toMatchObject({ Cliente: "Lucía Fernández" });
  });

  test.each<[string, (user: UserEvent) => unknown]>([
    ["con doble clic", (user) => user.dblClick(confirm())],
    ["con Enter repetido", (user) => user.keyboard("{Enter}{Enter}")],
    // React no llega a actualizar la pantalla entre uno y otro.
    [
      "en el mismo instante",
      () => {
        const button = confirm();
        act(() => {
          button.click();
          button.click();
        });
      },
    ],
  ])("confirmar otra vez %s no envía otra petición", async (_case, repeat) => {
    const release = hold("delete", ORDER_PATH);
    const { user, order } = await openOrder();
    await openDialog(user);
    const requests = recordRequests();
    confirm().focus();
    await repeat(user);
    await findStatus("Eliminando…");
    await user.click(confirm());
    release();

    await findTitle("Pedidos");
    expect(requests.filter((request) => request.startsWith("DELETE"))).toEqual([`DELETE /api/orders/${order.id}`]);
  });

  // Cerrar el diálogo parecería detener la eliminación.
  test("«Cancelar» y Escape no hacen nada", async () => {
    const release = hold("delete", ORDER_PATH);
    const { user } = await openOrder();
    await openDialog(user);
    await user.click(confirm());
    await findStatus("Eliminando…");
    await user.click(button("Cancelar"));
    await user.keyboard("{Escape}");

    expect(queryDialog()).toBeTruthy();
    expect(button("Cancelar").getAttribute("aria-disabled")).toBe("true");
    release();
    await findTitle("Pedidos");
  });

  // Un navegador que no conozca "closedby" lo cierra con el segundo Escape, aunque la página lo impida.
  test("si el navegador cierra el diálogo, el resultado se muestra igual", async () => {
    failDeletion();
    const release = hold("delete", ORDER_PATH);
    const { user } = await openOrder();
    await openDialog(user);
    await user.click(confirm());
    await findStatus("Eliminando…");
    act(() => document.querySelector("dialog")?.close());
    release();

    await waitForFailure(FAILURE);
    expect(document.activeElement).toBe(button("Eliminar pedido"));
  });

  test("quien sale de la ficha se queda donde está, y el pedido desaparece del listado", async () => {
    const release = hold("delete", ORDER_PATH);
    const { user } = await openOrder("/pedidos?status=PENDING");
    await openDialog(user);
    await user.click(confirm());
    await findStatus("Eliminando…");
    act(() => window.history.back());
    await findTitle("Pedidos");
    expect(await screen.findByRole("link", { name: "Lucía Fernández" })).toBeTruthy();
    await user.click(screen.getByRole("link", { name: "En corte" }));
    release();
    await act(() => delay(50));
    expect(currentUrl()).toBe("/pedidos?status=CUTTING");

    await user.click(screen.getByRole("link", { name: "Pendiente" }));
    await findStatus("1 pedido, página 1 de 1");
    expect(screen.queryByText("Lucía Fernández")).toBeNull();
  });
});

// Con los dos pedidos en memoria, React Router pasa de una ficha a la otra sin desmontar la página.
describe("salto a la ficha de otro pedido", () => {
  const findOther = () => findTitle("Pedido de Marta Quispe");

  async function openBoth() {
    const order = buildOrder();
    const other = buildOrder({ customerName: "Marta Quispe" });
    setOrders(rosa, [order, other]);
    window.history.pushState(null, "", `/pedidos/${order.id}`);
    const { user } = renderApp(`/pedidos/${other.id}`);
    await findOther();
    act(() => window.history.back());
    await findSheet();
    return user;
  }

  test("el diálogo abierto no pasa al otro pedido, y el foco va a su título", async () => {
    const user = await openBoth();
    await openDialog(user);
    act(() => window.history.forward());

    const title = await findOther();
    expect(queryDialog()).toBeNull();
    expect(document.activeElement).toBe(title);
  });

  test("al volver durante la espera, la ficha termina diciendo que el pedido ya no existe", async () => {
    const release = hold("delete", ORDER_PATH);
    const user = await openBoth();
    await openDialog(user);
    await user.click(confirm());
    await findStatus("Eliminando…");
    act(() => window.history.forward());
    await findOther();
    act(() => window.history.back());
    await findSheet();
    // Sin esperar a la consulta de la ficha, su 404 ocultaría el defecto.
    await act(() => delay(50));
    release();

    const title = await findTitle(NOT_FOUND);
    expect(document.activeElement).toBe(title);
    expect(document.body.textContent).not.toContain("Lucía Fernández");
  });
});

describe("pedido eliminado", () => {
  test("a quien salió de la ficha y volvió durante la espera le dice que ya no existe", async () => {
    const release = hold("delete", ORDER_PATH);
    const { user } = await openOrder("/pedidos?status=PENDING");
    await openDialog(user);
    await user.click(confirm());
    await findStatus("Eliminando…");
    act(() => window.history.back());
    await findTitle("Pedidos");
    await user.click(await screen.findByRole("link", { name: "Lucía Fernández" }));
    await findSheet();
    release();

    const title = await findTitle(NOT_FOUND);
    expect(document.activeElement).toBe(title);
    expect(document.body.textContent).not.toContain("Lucía Fernández");
    expect(screen.getByRole("link", { name: "Volver a los pedidos" })).toBeTruthy();
  });

  test("lleva al listado del que se vino, con un aviso y el foco en el título, y el pedido no se vuelve a ver ni a pedir", async () => {
    const orders = buildOrders(12, { status: "READY" });
    setOrders(rosa, orders);
    const { user, queryClient } = renderApp("/pedidos?status=READY&page=2");
    await user.click(await screen.findByRole("link", { name: "Cliente 11" }));
    await findTitle("Pedido de Cliente 11");
    await openDialog(user);
    const dialog = screen.getByRole<HTMLDialogElement>("dialog");
    const requests = recordRequests();
    const announcements = recordAnnouncements();
    // Con la respuesta retenida, lo que muestre el listado solo puede venir de la memoria.
    const release = hold("get");
    await user.click(confirm());

    const title = await findTitle("Pedidos");
    expect(currentUrl()).toBe("/pedidos?status=READY&page=2");
    expect(document.activeElement).toBe(title);
    expect(screen.getByText("Pedido eliminado")).toBeTruthy();
    expect(announcements).toContain("Pedido eliminado");
    // Se cerró, y no solo desapareció con la ficha: en ese caso Chrome no anuncia el aviso.
    expect(dialog.open).toBe(false);
    expect(screen.queryByText("Cliente 11")).toBeNull();

    release();
    expect(await screen.findByRole("link", { name: "Cliente 12" })).toBeTruthy();
    expect(screen.queryByText("Cliente 11")).toBeNull();
    expect(requests).toEqual(["GET /api/auth/me", `DELETE /api/orders/${orders[10]?.id}`, "GET /api/orders"]);
    const memory = queryClient.getQueryCache().getAll().map((query) => query.state.data);
    expect(JSON.stringify(memory)).not.toContain("Cliente 11");
  });

  test("desde una ficha abierta directamente, lleva al listado sin filtros", async () => {
    const { user } = await openOrder();
    await openDialog(user);
    await user.click(confirm());

    await findTitle("Pedidos");
    expect(currentUrl()).toBe("/pedidos");
    expect(await screen.findByRole("link", { name: "Marta Quispe" })).toBeTruthy();
    expect(screen.queryByText("Lucía Fernández")).toBeNull();
  });

  // Al fallar, un cambio de estado devuelve los listados a como estaban antes de él.
  test("si después falla un cambio de estado que seguía en curso, el pedido no reaparece en el listado", async () => {
    const release = hold("patch", "/api/orders/:id/status");
    const { user } = await openOrder("/pedidos");
    await user.click(screen.getByRole("button", { name: /^Pasar a / }));
    await openDialog(user);
    await user.click(confirm());
    await findTitle("Pedidos");
    await findStatus("1 pedido, página 1 de 1");
    hold("get");
    release();
    await act(() => delay(50));

    expect(screen.queryByText("Lucía Fernández")).toBeNull();
    expect(screen.getByRole("link", { name: "Marta Quispe" })).toBeTruthy();
  });
});

describe("la eliminación falla", () => {
  test("con un 500 se cierra el diálogo, el foco vuelve al botón y aparece el aviso, con los datos a la vista", async () => {
    failDeletion();
    const { user } = await openOrder();
    await openDialog(user);
    await user.click(confirm());

    await waitForFailure(FAILURE);
    expect(queryDialog()).toBeNull();
    expect(document.activeElement).toBe(button("Eliminar pedido"));
    expect(readSheet()).toMatchObject({ Cliente: "Lucía Fernández", Prenda: "Vestido de novia" });
  });

  test("al confirmar otra vez el aviso desaparece, y el pedido se elimina", async () => {
    failDeletion();
    const { user } = await openOrder();
    await openDialog(user);
    await user.click(confirm());
    await waitForFailure(FAILURE);
    const release = hold("delete", ORDER_PATH);
    await openDialog(user);
    await user.click(confirm());
    await findStatus("Eliminando…");

    // Sin quitarlo, un segundo fallo igual no se anunciaría.
    expect(document.body.textContent).not.toContain(FAILURE);
    release();
    await findTitle("Pedidos");
    expect(screen.getByText("Pedido eliminado")).toBeTruthy();
  });

  test("sin conexión lo explica, con los datos a la vista", async () => {
    const { user } = await openOrder();
    await openDialog(user);
    goOffline();
    await user.click(confirm());

    await waitForFailure("No pudimos eliminar el pedido. No pudimos conectar con el servicio. Inténtalo de nuevo más tarde");
    expect(queryDialog()).toBeNull();
    expect(readSheet()).toMatchObject({ Cliente: "Lucía Fernández", Prenda: "Vestido de novia" });
  });

  test("si ya se había eliminado en otra pestaña, la ficha dice que no existe", async () => {
    const { user } = await openOrder("/pedidos?status=PENDING");
    setOrders(rosa, []);
    await openDialog(user);
    await user.click(confirm());

    const title = await findTitle(NOT_FOUND);
    expect(document.activeElement).toBe(title);
    expect(queryDialog()).toBeNull();
    expect(failures()).toEqual([]);
    await user.click(screen.getByRole("link", { name: "Volver a los pedidos" }));
    expect(currentUrl()).toBe("/pedidos?status=PENDING");
  });

  // La API lo eliminó, pero la respuesta no llegó: decir que no se pudo sería falso.
  test("si solo se perdió la respuesta, la ficha dice que el pedido no existe", async () => {
    const { user } = await openOrder("/pedidos");
    server.use(
      http.delete(ORDER_PATH, () => {
        setOrders(rosa, []);
        return HttpResponse.error();
      }),
    );
    await openDialog(user);
    await user.click(confirm());

    await findTitle(NOT_FOUND);
    expect(failures()).toEqual([]);

    // Con la respuesta retenida, lo que muestre el listado solo puede venir de la memoria.
    hold("get");
    await user.click(screen.getByRole("link", { name: "Volver a los pedidos" }));
    await findTitle("Pedidos");
    expect(screen.queryByText("Lucía Fernández")).toBeNull();
  });

  test("con la sesión vencida pide iniciarla, y vuelve a la ficha con el pedido", async () => {
    const { user, order } = await openOrder();
    setSession(null);
    await openDialog(user);
    await user.click(confirm());
    await findTitle("Iniciar sesión");
    await logIn(user);

    await findSheet();
    expect(currentUrl()).toBe(`/pedidos/${order.id}`);
    expect(queryDialog()).toBeNull();
    expect(failures()).toEqual([]);
  });
});
