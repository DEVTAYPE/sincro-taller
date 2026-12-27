import { expect, type Locator } from "@playwright/test";

// Más que las paradas de cualquier página de la prueba: solo evita un bucle sin fin.
const MAX_TABS = 30;

// Llega a un control como lo haría una persona sin ratón, y comprueba que su marco de foco se vea.
export async function tabTo(control: Locator): Promise<void> {
  // La página puede estar cargando: pulsar Tab antes recorrería una que está por desaparecer.
  await expect(control).toBeVisible();

  for (let tabs = 0; tabs < MAX_TABS; tabs += 1) {
    await control.page().keyboard.press("Tab");
    if (await control.evaluate((element) => element === document.activeElement)) {
      // El estilo además del ancho: el marco propio del navegador no es "solid".
      await expect(control).toHaveCSS("outline-style", "solid");
      await expect(control).toHaveCSS("outline-width", "3px");
      return;
    }
  }
  throw new Error(`No se llegó con ${MAX_TABS} pulsaciones de Tab a ${control.toString()}`);
}
