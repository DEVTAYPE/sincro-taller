import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { logIn, rosa } from "../support/log-in";

const IMAGES_DIR = resolve(import.meta.dirname, "../../docs/manual");

async function capture(page: Page, name: string, { fullPage = true } = {}): Promise<void> {
  await page.screenshot({ path: resolve(IMAGES_DIR, `${name}.png`), fullPage });
}

// Para copiar el enlace de seguimiento y leerlo.
test.use({ permissions: ["clipboard-read", "clipboard-write"] });

// Una sola prueba: cada imagen parte de lo que dejó la anterior, en el orden del manual. Espera los mismos textos
// que cita MANUAL.md: si uno cambia en la aplicación, falla aquí y avisa que hay que corregirlo allí.
test("las imágenes del manual", async ({ page, browser }) => {
  // Inventados, como los de la semilla. El teléfono sigue la numeración de los suyos.
  const customerName = "Valeria Núñez";

  await test.step("entrar", async () => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Iniciar sesión" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Ingresar" })).toBeVisible();
    await capture(page, "login");

    // Las pruebas solo leen los pedidos de este taller. Aquí se pueden cambiar: la base se crea en cada ejecución.
    await logIn(page, rosa);
    await expect(page.getByText(/página 1 de/)).toBeVisible();
    await capture(page, "order-list");
  });

  await test.step("crear un pedido", async () => {
    await page.getByRole("link", { name: "Nuevo pedido" }).click();
    await expect(page.getByRole("heading", { name: "Nuevo pedido" })).toBeVisible();
    await page.getByLabel("Cliente", { exact: true }).fill(customerName);
    await page.getByLabel("Teléfono").fill("900 000 026");
    await page.getByLabel("Prenda").fill("Vestido de gala");
    await page.getByLabel("Fecha de entrega").fill("2027-03-05");
    await page.getByLabel("Busto").fill("91.5");
    await page.getByLabel("Cintura").fill("72");
    await page.getByLabel("Cadera").fill("98");
    await page.getByLabel("Largo").fill("140");
    await page.getByLabel("Total en soles").fill("350.50");
    await page.getByLabel("Adelanto en soles").fill("100");
    await page.getByLabel("Notas (opcional)").fill("Forro de seda.");
    await expect(page.getByText("Saldo: S/ 250.50")).toBeVisible();
    await capture(page, "new-order");

    await page.getByRole("button", { name: "Crear pedido" }).click();
    await expect(page.getByText("Pedido creado")).toBeVisible();
    await capture(page, "order-created");
  });

  await test.step("buscar y filtrar", async () => {
    await page.getByRole("link", { name: "Volver a los pedidos" }).click();
    await page.getByLabel("Buscar por cliente").fill("vale");
    await expect(page.getByText("1 pedido, página 1 de 1")).toBeVisible();
    await capture(page, "search");

    await page.getByLabel("Buscar por cliente").clear();
    await page.getByRole("navigation", { name: "Filtrar por estado" }).getByRole("link", { name: "En prueba" }).click();
    await expect(page.getByText("3 pedidos, página 1 de 1")).toBeVisible();
    await capture(page, "status-filter");
  });

  await test.step("avanzar el estado", async () => {
    const allOrders = page.getByRole("link", { name: "Todos" });
    await allOrders.click();
    // Escribir antes de que el filtro cambie lo dejaría en «En prueba»: la búsqueda conserva el que está a la vista.
    await expect(allOrders).toHaveAttribute("aria-current", "true");
    await page.getByLabel("Buscar por cliente").fill(customerName);
    await page.getByRole("link", { name: customerName }).click();
    await page.getByRole("button", { name: "Pasar a En corte" }).click();
    await expect(page.getByRole("button", { name: "Pasar a En prueba" })).toBeVisible();
    // Se libera cuando la API responde: antes, la imagen mostraría un cambio sin confirmar.
    await expect(page.getByRole("button", { name: "Pasar a En prueba" })).toHaveAttribute("aria-disabled", "false");
    await capture(page, "status-advanced");
  });

  await test.step("editar", async () => {
    await page.getByRole("link", { name: "Editar pedido" }).click();
    await expect(page.getByRole("heading", { name: "Editar pedido" })).toBeVisible();
    await page.getByLabel("Adelanto en soles").fill("200");
    await expect(page.getByText("Saldo: S/ 150.50")).toBeVisible();
    await capture(page, "edit-order");

    await page.getByRole("button", { name: "Guardar cambios" }).click();
    await expect(page.getByText("Cambios guardados")).toBeVisible();
  });

  await test.step("compartir el seguimiento", async () => {
    // Al recargar desaparece «Cambios guardados»: con dos avisos no se sabría cuál es el de este paso.
    await page.reload();
    await page.getByRole("button", { name: "Copiar enlace de seguimiento" }).click();
    await expect(page.getByText("Enlace copiado")).toBeVisible();
    await capture(page, "tracking-link-copied");

    // Otro contexto no comparte la sesión: es el celular del cliente.
    const trackingLink = await page.evaluate(() => navigator.clipboard.readText());
    const customer = await browser.newContext({ viewport: { width: 390, height: 480 } });
    const customerPage = await customer.newPage();
    await customerPage.goto(trackingLink);
    await expect(customerPage.getByText("(estado actual)")).toBeVisible();
    await capture(customerPage, "customer-tracking");
    await customer.close();
  });

  await test.step("eliminar", async () => {
    await page.reload();
    await page.getByRole("button", { name: "Eliminar pedido" }).click();
    await expect(page.getByRole("heading", { name: "¿Eliminar este pedido?" })).toBeVisible();
    // Solo la ventana: en la página entera, el fondo oscuro del diálogo no llega hasta arriba.
    await capture(page, "delete-order", { fullPage: false });

    await page.getByRole("button", { name: "Sí, eliminar" }).click();
    await expect(page.getByText("Pedido eliminado")).toBeVisible();
  });

  await test.step("errores comunes", async () => {
    await page.goto("/pedidos/nuevo");
    await page.getByLabel("Cliente", { exact: true }).fill("Rosario Ibáñez");
    await page.getByLabel("Teléfono").fill("9000");
    await page.getByLabel("Prenda").fill("Falda plisada");
    await page.getByLabel("Cintura").fill("70,5");
    await page.getByLabel("Total en soles").fill("1,200");
    await page.getByRole("button", { name: "Crear pedido" }).click();
    await expect(page.getByText("Ingresa el adelanto. Si no hubo, escribe 0")).toBeVisible();
    await capture(page, "form-errors");

    await page.goto("/pedidos?q=Marta");
    await page.getByRole("link", { name: "Marta Quispe" }).click();
    await page.getByLabel("Simular fallo del servidor").check();
    await page.getByRole("button", { name: "Pasar a En corte" }).click();
    await expect(page.getByText(/^No pudimos pasar el pedido de Marta Quispe a En corte\./)).toBeVisible();
    // El aviso es el de un fallo real. Sin la marca, la imagen no invita a usar la casilla.
    await page.getByLabel("Simular fallo del servidor").uncheck();
    await capture(page, "status-failure");
  });
});
