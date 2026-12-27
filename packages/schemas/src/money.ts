// Recibe un importe ya validado, como "350.5". Une las cifras en vez de multiplicar por
// 100: 19.99 * 100 da 1998.9999999999998.
export function solesToCents(soles: string): number {
  const [whole = "", decimals = ""] = soles.split(".");
  return Number(whole + decimals.padEnd(2, "0"));
}

// La conversión contraria, para escribir en un campo un importe guardado: siempre con dos
// decimales. Separa las cifras en vez de dividir, por el mismo motivo.
export function centsToSoles(cents: number): string {
  const digits = String(cents).padStart(3, "0");
  return `${digits.slice(0, -2)}.${digits.slice(-2)}`;
}
