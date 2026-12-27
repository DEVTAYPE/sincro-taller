// Los datos que muestra la ficha de un pedido, cada uno junto a su nombre.
export function readSheet(): Record<string, string | null | undefined> {
  return Object.fromEntries([...document.querySelectorAll("dt")].map((term) => [term.textContent, term.nextElementSibling?.textContent]));
}
