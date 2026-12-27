const currency = new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" });

// "2026-12-25" se lee como medianoche UTC: con la hora de Lima se mostraría el 24.
const date = new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeZone: "UTC" });

// Dividir aquí es seguro: el resultado se redondea a dos decimales y solo se muestra.
export function formatCents(cents: number): string {
  return currency.format(cents / 100);
}

export function formatDate(isoDate: string): string {
  return date.format(new Date(isoDate));
}
