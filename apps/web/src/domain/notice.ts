// Lee el aviso que deja un formulario en el estado del historial al ir a otra página. React
// Router entrega ese estado sin tipo.
export function readNotice(state: unknown): string | null {
  if (typeof state !== "object" || state === null || !("notice" in state)) return null;
  return typeof state.notice === "string" ? state.notice : null;
}
