import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll } from "vitest";
import { resetData, server } from "./server";

// jsdom no dibuja la página, así que no trae esta función.
Element.prototype.scrollIntoView = () => {};

// Tampoco trae los diálogos modales. Esto imita solo lo que usa la web: demuestra que los llama bien, y no
// que el navegador cumpla su parte.
let opener: Element | null = null;

HTMLDialogElement.prototype.showModal = function () {
  opener = document.activeElement;
  this.open = true;
  this.querySelector("button")?.focus();
};

HTMLDialogElement.prototype.close = function () {
  if (!this.open) return;
  this.open = false;
  if (opener instanceof HTMLElement) opener.focus();
};

// El navegador avisa de Escape con "cancel", y cierra si nadie lo impide.
document.addEventListener("keydown", ({ key }) => {
  const dialog = document.querySelector<HTMLDialogElement>("dialog[open]");
  if (key === "Escape" && dialog?.dispatchEvent(new Event("cancel", { cancelable: true }))) dialog.close();
});

// Una petición sin respuesta preparada hace fallar la prueba en vez de salir a la red.
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));

afterEach(() => {
  // Testing Library solo limpia por su cuenta si Vitest expone sus funciones como globales.
  cleanup();
  server.resetHandlers();
  resetData();
});

afterAll(() => server.close());
