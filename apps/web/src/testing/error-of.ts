// El mensaje que un lector de pantalla lee junto al campo.
export function errorOf(field: HTMLElement): string | null {
  const id = field.getAttribute("aria-describedby");
  if (field.getAttribute("aria-invalid") !== "true" || !id) return null;
  return document.getElementById(id)?.textContent ?? null;
}
