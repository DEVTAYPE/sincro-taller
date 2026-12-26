const DEFAULT_PATH = "/pedidos";

// Lee la ruta que guardó la página protegida al enviar al login. React Router entrega ese
// estado sin tipo, y solo se acepta una ruta interna: "//otro.test" sería otro sitio.
export function readReturnPath(state: unknown): string {
  if (typeof state !== "object" || state === null || !("from" in state)) return DEFAULT_PATH;
  const { from } = state;
  return typeof from === "string" && /^\/(?!\/)/.test(from) ? from : DEFAULT_PATH;
}
