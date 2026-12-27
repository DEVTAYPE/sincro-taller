import type { Page } from "@playwright/test";

export interface Workshop {
  email: string;
  password: string;
}

// De la semilla. Las pruebas que crean pedidos usan este taller, para no alterar los del otro.
export const manuel: Workshop = { email: "manuel@taller.test", password: "costura-manuel-2026" };

// También de la semilla. Las pruebas que lo usan solo leen sus pedidos.
export const rosa: Workshop = { email: "rosa@taller.test", password: "costura-rosa-2026" };

// Con la página de login ya abierta: cada prueba llega a ella por su propio camino.
export async function logIn(page: Page, { email, password }: Workshop): Promise<void> {
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Ingresar" }).click();
}
