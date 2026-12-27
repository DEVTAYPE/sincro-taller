import { expect, test } from "@playwright/test";
import { logIn, rosa } from "../support/log-in";

test("un enlace con filtros abre ese listado, y un solo «Atrás» vuelve a él", async ({ page }) => {
  const search = page.getByLabel("Buscar por cliente");
  const statusFilter = page.getByRole("navigation", { name: "Filtrar por estado" });
  const customers = page.getByRole("list", { name: "Pedidos" }).getByRole("link");

  async function expectLinkedList(): Promise<void> {
    await expect(page).toHaveURL("/pedidos?status=PENDING&q=sal");
    await expect(statusFilter.getByRole("link", { name: "Pendiente" })).toHaveAttribute("aria-current", "true");
    await expect(search).toHaveValue("sal");
    await expect(page.getByText("2 pedidos, página 1 de 1")).toBeVisible();
    await expect(customers).toHaveText(["Salvador Ríos", "Salud Paredes"]);
  }

  // Sin sesión: el login debe devolver al enlace, con sus filtros.
  await page.goto("/pedidos?status=PENDING&q=sal");
  await logIn(page, rosa);
  await expectLinkedList();

  await statusFilter.getByRole("link", { name: "Todos" }).click();
  await expect(page).toHaveURL("/pedidos?q=sal");
  await expect(page.getByText("4 pedidos, página 1 de 1")).toBeVisible();

  // Letra por letra y no con fill(), que cambia el texto de una vez: así se nota si cada una crea historial.
  await search.press("End");
  await search.pressSequentially("ud");
  await expect(page).toHaveURL("/pedidos?q=salud");
  await expect(page.getByText("1 pedido, página 1 de 1")).toBeVisible();
  await expect(customers).toHaveText(["Salud Paredes"]);

  await page.goBack();
  await expectLinkedList();
});
