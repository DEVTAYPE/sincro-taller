import { expect, test, type Page } from "@playwright/test";
import { logIn, rosa } from "../support/log-in";

// Demora las peticiones a una dirección hasta llamar a la función que devuelve. Después siguen a la API real:
// ninguna respuesta se simula.
async function hold(page: Page, url: string): Promise<() => void> {
  let release = (): void => {};
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(url, async (route) => {
    await released;
    await route.continue();
  });
  return release;
}

test("un cambio de estado que falla se ve al instante, se revierte y se explica", async ({ page }) => {
  // Con la búsqueda, porque no está en la primera página del listado.
  await page.goto("/pedidos?q=Marta");
  await logIn(page, rosa);
  await page.getByRole("link", { name: "Marta Quispe" }).click();
  // El listado también muestra «Pendiente»: sin esperar la ficha, más abajo se retendría su primera carga.
  await expect(page.getByRole("heading", { name: "Pedido de Marta Quispe" })).toBeVisible();

  const status = page.getByRole("definition").filter({ hasText: /^(Pendiente|En corte)$/ });
  await expect(status).toHaveText("Pendiente");

  // La API responde en milisegundos: sin retener el cambio, «En corte» pasaría sin que la prueba lo vea.
  const releaseChange = await hold(page, "**/api/orders/*/status");
  // Tras el fallo, la ficha vuelve a consultar el pedido. Esa respuesta también trae «Pendiente», y escondería
  // una reversión que no funciona.
  const releaseOrder = await hold(page, "**/api/orders/*");

  await page.getByLabel("Simular fallo del servidor").check();
  const answered = page.waitForResponse((response) => response.request().method() === "PATCH");
  await page.getByRole("button", { name: "Pasar a En corte" }).click();
  await expect(status).toHaveText("En corte");

  releaseChange();
  expect((await answered).status()).toBe(500);
  await expect(status).toHaveText("Pendiente");

  releaseOrder();
  await expect(
    page.getByText("No pudimos pasar el pedido de Marta Quispe a En corte. Ocurrió un error inesperado. Inténtalo de nuevo", { exact: true }),
  ).toBeVisible();
  await expect(status).toHaveText("Pendiente");

  // Lo que se ve tras recargar viene de la base: el cambio no se guardó.
  await page.reload();
  await expect(status).toHaveText("Pendiente");
});
