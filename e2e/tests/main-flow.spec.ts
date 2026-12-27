import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { logIn, manuel } from "../support/log-in";

// Para leer el enlace que copia la ficha.
test.use({ permissions: ["clipboard-read", "clipboard-write"] });

test("un pedido se crea, avanza, se encuentra en el listado y su cliente lo sigue sin sesión", async ({ page, browser }) => {
  // Único: buscarlo da un solo resultado aunque la prueba se repita sobre la misma base.
  const customerName = `Valeria Núñez ${randomUUID().slice(0, 8)}`;
  const customerPhone = "987 654 321";

  await page.goto("/pedidos");
  await logIn(page, manuel);

  await page.getByRole("link", { name: "Nuevo pedido" }).click();
  // exact: sin él, también coincide con «Buscar por cliente», del listado que está por desaparecer.
  await page.getByLabel("Cliente", { exact: true }).fill(customerName);
  await page.getByLabel("Teléfono").fill(customerPhone);
  await page.getByLabel("Prenda").fill("Vestido de gala");
  await page.getByLabel("Fecha de entrega").fill("2027-03-05");
  await page.getByLabel("Busto").fill("91.5");
  await page.getByLabel("Total en soles").fill("350.50");
  await page.getByLabel("Adelanto en soles").fill("100");
  await page.getByLabel("Notas (opcional)").fill("Forro de seda.");
  await page.getByRole("button", { name: "Crear pedido" }).click();

  await expect(page.getByText("Pedido creado")).toBeVisible();
  await expect(page.getByRole("heading", { name: `Pedido de ${customerName}` })).toBeVisible();
  await expect(page.getByRole("term")).toHaveText(["Cliente", "Teléfono", "Prenda", "Estado", "Entrega", "Total", "Adelanto", "Saldo", "Busto"]);
  await expect(page.getByRole("definition")).toHaveText([
    customerName,
    customerPhone,
    "Vestido de gala",
    "Pendiente",
    "5 mar. 2027",
    "S/ 350.50",
    "S/ 100.00",
    "S/ 250.50",
    "91.5 cm",
  ]);
  await expect(page.getByText("Forro de seda.")).toBeVisible();

  // La ficha cambia antes de que la API conteste: solo la respuesta demuestra que se guardó. Se espera
  // desde antes de pulsar, para no perderla si llega enseguida.
  const saved = page.waitForResponse((response) => response.request().method() === "PATCH");
  await page.getByRole("button", { name: "Pasar a En corte" }).click();
  expect((await saved).status()).toBe(200);
  await expect(page.getByRole("button", { name: "Pasar a En prueba" })).toBeVisible();

  await page.getByRole("link", { name: "Volver a los pedidos" }).click();
  await page.getByLabel("Buscar por cliente").fill(customerName);
  const statusFilter = page.getByRole("navigation", { name: "Filtrar por estado" });
  // La búsqueda sola ya deja un pedido: con el estado anterior no debe quedar ninguno. Sin este paso, la
  // prueba no notaría un filtro que no llega a la API.
  await statusFilter.getByRole("link", { name: "Pendiente" }).click();
  await expect(page.getByText("Ningún pedido coincide con estos filtros")).toBeVisible();
  await statusFilter.getByRole("link", { name: "En corte" }).click();
  await expect(page.getByText("1 pedido, página 1 de 1")).toBeVisible();
  const orders = page.getByRole("list", { name: "Pedidos" });
  await expect(orders.getByRole("definition")).toHaveText([customerName, "Vestido de gala", "En corte", "5 mar. 2027", "S/ 250.50"]);

  await orders.getByRole("link", { name: customerName }).click();
  await page.getByRole("button", { name: "Copiar enlace de seguimiento" }).click();
  await expect(page.getByText("Enlace copiado")).toBeVisible();
  const trackingLink = await page.evaluate(() => navigator.clipboard.readText());

  // Un contexto nuevo no comparte las cookies: es el navegador de otra persona.
  const visitor = await browser.newContext();
  const visitorPage = await visitor.newPage();
  await visitorPage.goto(trackingLink);
  await expect(visitorPage.getByRole("heading", { name: "Seguimiento del pedido" })).toBeVisible();
  await expect(visitorPage.getByRole("term")).toHaveText(["Prenda", "Estado", "Entrega", "Saldo"]);
  await expect(visitorPage.getByRole("definition")).toHaveText(["Vestido de gala", /En corte \(estado actual\)/, "5 mar. 2027", "S/ 250.50"]);
  await expect(visitorPage.getByText(customerPhone)).toHaveCount(0);
  await visitor.close();
});
