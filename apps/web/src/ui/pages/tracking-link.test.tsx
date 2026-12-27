import { act, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import { buildOrder } from "../../testing/build-order";
import { recordAnnouncements } from "../../testing/record-announcements";
import { renderApp } from "../../testing/render-app";
import { rosa, setOrders, setSession } from "../../testing/server";

// Con el dominio: el cliente la abre desde otro equipo.
const ADDRESS = "http://localhost:3000/seguimiento/token-de-prueba";
const COPIED = "Enlace copiado";
const FIELD = "Enlace de seguimiento";

const copyButton = () => screen.getByRole("button", { name: "Copiar enlace de seguimiento" });

const findSheet = (customer: string) => screen.findByRole("heading", { level: 1, name: `Pedido de ${customer}` });

// Testing Library reemplaza el portapapeles de jsdom, que no existe, por uno en memoria.
async function openOrder() {
  const order = buildOrder({ trackingToken: "token-de-prueba" });
  setOrders(rosa, [order]);
  const { user } = renderApp(`/pedidos/${order.id}`);
  await findSheet("Lucía Fernández");
  return user;
}

beforeEach(() => setSession(rosa));

test("con Enter copia la dirección completa y lo anuncia, y el foco sigue en el botón", async () => {
  const user = await openOrder();
  const announcements = recordAnnouncements();
  copyButton().focus();
  await user.keyboard("{Enter}");

  expect(await screen.findByText(COPIED)).toBeTruthy();
  expect(await navigator.clipboard.readText()).toBe(ADDRESS);
  expect(announcements).toEqual([COPIED]);
  expect(document.activeElement).toBe(copyButton());
});

test("al copiar otra vez, el aviso se anuncia de nuevo", async () => {
  const user = await openOrder();
  const announcements = recordAnnouncements();
  for (const times of [1, 2]) {
    await user.click(copyButton());
    await waitFor(() => expect(announcements).toEqual(Array(times).fill(COPIED)));
  }
  expect(screen.getAllByText(COPIED)).toHaveLength(1);
});

test.each<[string, () => void]>([
  ["rechaza la copia", () => vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new DOMException("", "NotAllowedError"))],
  // Es lo que ocurre sin HTTPS, por ejemplo al abrir la web por la dirección IP del equipo.
  ["no tiene portapapeles", () => Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true })],
])("si el navegador %s, lo anuncia cada vez y ofrece la dirección para copiarla a mano", async (_case, breakClipboard) => {
  const user = await openOrder();
  expect(screen.queryByLabelText(FIELD)).toBeNull();
  breakClipboard();
  const announcements = recordAnnouncements();
  for (const times of [1, 2]) {
    await user.click(copyButton());
    await waitFor(() => expect(announcements).toEqual(Array(times).fill("No pudimos copiar el enlace. Cópialo a mano")));
  }
  expect(screen.queryByText(COPIED)).toBeNull();

  // Solo con el teclado: Tab llega al campo, con la dirección ya seleccionada.
  await user.tab();
  const field = screen.getByLabelText<HTMLTextAreaElement>(FIELD);
  expect(document.activeElement).toBe(field);
  expect(field.value.slice(field.selectionStart, field.selectionEnd)).toBe(ADDRESS);
  expect(field.readOnly).toBe(true);
});

// Con los dos pedidos en memoria, React Router pasa de una ficha a la otra sin desmontar la página.
test("al saltar a la ficha de otro pedido, el aviso no pasa a ella", async () => {
  const order = buildOrder();
  const other = buildOrder({ customerName: "Marta Quispe" });
  setOrders(rosa, [order, other]);
  window.history.pushState(null, "", `/pedidos/${order.id}`);
  const { user } = renderApp(`/pedidos/${other.id}`);
  await findSheet("Marta Quispe");
  act(() => window.history.back());
  await findSheet("Lucía Fernández");
  await user.click(copyButton());
  await screen.findByText(COPIED);
  act(() => window.history.forward());

  await findSheet("Marta Quispe");
  expect(screen.queryByText(COPIED)).toBeNull();
});
