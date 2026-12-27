import type { OrderResponse } from "@sincro/schemas";
import { screen } from "@testing-library/react";
import { http } from "msw";
import { expect, test, vi } from "vitest";
import { buildOrder } from "../../testing/build-order";
import { findStatus } from "../../testing/find-status";
import { hold } from "../../testing/hold";
import { readSheet } from "../../testing/read-sheet";
import { recordAnnouncements } from "../../testing/record-announcements";
import { currentUrl, renderApp } from "../../testing/render-app";
import { returnToTab } from "../../testing/return-to-tab";
import { errorResponse, rosa, server, setOrders, setSession } from "../../testing/server";

const ADDRESS = "/seguimiento/token-de-prueba";
const TRACKING_PATH = "/api/tracking/:token";
const TITLE = "Seguimiento del pedido";
const UNEXPECTED = "Ocurrió un error inesperado. Inténtalo de nuevo";

const findTitle = (name: string) => screen.findByRole("heading", { level: 1, name });

// Abre el enlace de un pedido del taller de Rosa.
function openTracking(fields: Partial<OrderResponse> = {}) {
  setOrders(rosa, [buildOrder({ trackingToken: "token-de-prueba", ...fields })]);
  return renderApp(ADDRESS);
}

// Con la sesión iniciada: sin ella, la cabecera no podría aparecer y su ausencia no demostraría nada.
test("muestra los cuatro datos y el estado actual entre los cinco, sin la cabecera del taller ni enlaces", async () => {
  setSession(rosa);
  openTracking({ status: "CUTTING" });
  await findTitle(TITLE);

  // Por la etiqueta y no por el rol, que es el mismo en una lista sin orden.
  const steps = [...document.querySelectorAll("ol > li")];
  const texts = ["Pendiente", "En corte (estado actual)", "En prueba", "Listo", "Entregado"];
  expect(steps.map((step) => step.textContent)).toEqual(texts);
  expect(steps.map((step) => step.getAttribute("aria-current"))).toEqual([null, "step", null, null, null]);
  expect(readSheet()).toEqual({
    Prenda: "Vestido de novia",
    Estado: texts.join(""),
    Entrega: "25 dic. 2026",
    Saldo: "S/\u00a0250.00",
  });

  expect(document.title).toBe(`${TITLE} | Sincro Taller`);
  expect(screen.queryByText(rosa.workshopName)).toBeNull();
  expect(screen.queryAllByRole("link")).toEqual([]);
});

test("con saldo cero dice «Pagado», sin ningún importe", async () => {
  openTracking({ depositCents: 35000, balanceCents: 0 });
  await findTitle(TITLE);

  expect(readSheet()).toMatchObject({ Saldo: "Pagado" });
});

// «otro%2Ftoken» es un solo token: sin volver a codificarlo, la petición iría a otra ruta de la API.
test("un enlace no válido lo dice en el título, con el foco en él, sin «Reintentar» ni enlaces", async () => {
  setOrders(rosa, [buildOrder({ trackingToken: "token-de-prueba" })]);
  renderApp("/seguimiento/otro%2Ftoken");

  const title = await findTitle("Este enlace no es válido");
  expect(document.activeElement).toBe(title);
  expect(screen.queryByRole("button")).toBeNull();
  expect(screen.queryAllByRole("link")).toEqual([]);
});

test("si la consulta falla, al reintentar anuncia la carga, y al llegar los datos el foco va al título", async () => {
  server.use(http.get(TRACKING_PATH, () => errorResponse(500, UNEXPECTED)));
  const { user } = openTracking();
  await findTitle("No pudimos cargar el pedido");
  expect(screen.getByRole("alert").textContent).toBe(UNEXPECTED);
  const region = screen.getByRole("status");
  const retry = screen.getByRole("button", { name: "Reintentar" });

  server.resetHandlers();
  const release = hold("get", TRACKING_PATH);
  const announcements = recordAnnouncements();
  // Sin datos, volver a la pestaña no repite la consulta: el botón desaparecería con el foco dentro.
  await returnToTab();
  expect(document.contains(retry)).toBe(true);
  await user.click(retry);
  await findStatus("Cargando el pedido…");
  expect(announcements).toEqual(["Cargando el pedido…"]);
  // La región ya existía: si apareciera con su texto, un lector de pantalla podría no leerlo.
  expect(screen.getByRole("status")).toBe(region);
  expect(screen.queryByRole("alert")).toBeNull();

  release();
  const title = await findTitle(TITLE);
  expect(document.activeElement).toBe(title);
  expect(readSheet()).toMatchObject({ Prenda: "Vestido de novia" });
});

test("se abre sin sesión y sin consultarla, y pide a los buscadores que no la muestren", async () => {
  const sessionCheck = vi.fn(() => errorResponse(401, "Debes iniciar sesión"));
  server.use(http.get("/api/auth/me", () => sessionCheck()));
  openTracking();
  await findTitle(TITLE);

  expect(readSheet()).toMatchObject({ Prenda: "Vestido de novia" });
  expect(sessionCheck).not.toHaveBeenCalled();
  expect(currentUrl()).toBe(ADDRESS);
  expect(document.head.querySelector("meta[name=robots]")?.getAttribute("content")).toBe("noindex");
});

test("si falla al volver a la pestaña siguen los datos, y la vuelta siguiente anuncia el estado nuevo", async () => {
  openTracking({ status: "CUTTING" });
  const title = await findTitle(TITLE);
  const update = vi.fn(() => errorResponse(500, UNEXPECTED));
  server.use(http.get(TRACKING_PATH, () => update()));
  await returnToTab();
  expect(update).toHaveBeenCalledOnce();
  expect(document.contains(title)).toBe(true);
  expect(readSheet()).toMatchObject({ Prenda: "Vestido de novia" });

  server.resetHandlers();
  setOrders(rosa, [buildOrder({ trackingToken: "token-de-prueba", status: "FITTING" })]);
  const announcements = recordAnnouncements();
  await returnToTab();
  const status = await screen.findByText("En prueba", { selector: "[aria-current=step] > *" });
  expect(announcements.join("")).toContain("En prueba (estado actual)");
  // La lista entera: solo con lo que cambió se oiría también «En corte», que ya no es el estado.
  expect(status.closest("[aria-live]")?.getAttribute("aria-atomic")).toBe("true");
});

test("si al volver a la pestaña el pedido ya no existe, lo dice en el título, con el foco en él", async () => {
  openTracking();
  // Si el foco siguiera en el título anterior, no se sabría si el nuevo lo recibe.
  (await findTitle(TITLE)).blur();
  setOrders(rosa, []);
  await returnToTab();
  const title = await findTitle("Este enlace no es válido");
  expect(document.activeElement).toBe(title);

  // Los datos siguen en memoria: si insistiera, un fallo de red los mostraría otra vez.
  server.use(http.get(TRACKING_PATH, () => errorResponse(500, UNEXPECTED)));
  await returnToTab();
  expect(document.contains(title)).toBe(true);
  expect(readSheet()).toEqual({});
});
