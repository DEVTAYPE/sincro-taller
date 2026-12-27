import { expect, test } from "@playwright/test";
import { manuel } from "../support/log-in";
import { tabTo } from "../support/tab-to";

test("un pedido se crea y avanza usando solo el teclado, con el foco siempre visible", async ({ page }) => {
  const { keyboard } = page;

  async function typeIn(label: string, text: string): Promise<void> {
    // exact: «Cliente» coincidiría también con «Buscar por cliente», del listado que está por desaparecer.
    await tabTo(page.getByLabel(label, { exact: true }));
    await keyboard.type(text);
  }

  await page.goto("/pedidos");
  await typeIn("Correo", manuel.email);
  await typeIn("Contraseña", manuel.password);
  await tabTo(page.getByRole("button", { name: "Ingresar" }));
  await keyboard.press("Enter");

  await tabTo(page.getByRole("link", { name: "Nuevo pedido" }));
  await keyboard.press("Enter");

  await typeIn("Cliente", "Rosario Ibáñez");
  await typeIn("Teléfono", "912 345 678");
  await typeIn("Prenda", "Falda plisada");
  // Día, mes y año seguidos: el campo pasa solo de una parte a la siguiente.
  await typeIn("Fecha de entrega", "05032027");
  await typeIn("Cintura", "70.5");
  await typeIn("Total en soles", "120");
  await typeIn("Adelanto en soles", "50");
  await tabTo(page.getByRole("button", { name: "Crear pedido" }));
  await keyboard.press("Enter");

  await expect(page.getByRole("heading", { name: "Pedido de Rosario Ibáñez" })).toBeVisible();
  const sheet = (status: string) => ["Rosario Ibáñez", "912 345 678", "Falda plisada", status, "5 mar. 2027", "S/ 120.00", "S/ 50.00", "S/ 70.00", "70.5 cm"];
  await expect(page.getByRole("definition")).toHaveText(sheet("Pendiente"));

  await tabTo(page.getByRole("button", { name: "Pasar a En corte" }));
  // Recargar antes de la respuesta cancelaría el cambio, que la ficha ya muestra.
  const saved = page.waitForResponse((response) => response.request().method() === "PATCH");
  await keyboard.press("Enter");
  expect((await saved).status()).toBe(200);
  // El mismo botón, con el estado siguiente: quien usa el teclado no pierde su lugar.
  await expect(page.getByRole("button", { name: "Pasar a En prueba" })).toBeFocused();

  await page.reload();
  await expect(page.getByRole("definition")).toHaveText(sheet("En corte"));
});
