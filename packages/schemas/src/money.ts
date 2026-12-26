// Recibe un importe ya validado, como "350.5". Une las cifras en vez de multiplicar por
// 100: 19.99 * 100 da 1998.9999999999998.
export function solesToCents(soles: string): number {
  const [whole = "", decimals = ""] = soles.split(".");
  return Number(whole + decimals.padEnd(2, "0"));
}
