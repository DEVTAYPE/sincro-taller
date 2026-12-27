import { MEASUREMENTS, orderSchema, solesToCents, type Measurements } from "@sincro/schemas";

// Arma lo que valida orderSchema. Cada campo se llama como la ruta de su error, por ejemplo
// "measurements.bust": el mensaje encuentra su campo, venga del esquema o de la API.
export function readOrderForm(formData: FormData) {
  const measurements: Measurements = {};
  for (const name of MEASUREMENTS) {
    const text = formData.get(`measurements.${name}`);
    // Solo se omite la vacía. «abc» da NaN, y es el esquema quien lo rechaza con su mensaje:
    // filtrarlo aquí perdería la medida sin avisar.
    if (text) measurements[name] = Number(text);
  }
  return { ...Object.fromEntries(formData), measurements };
}

// null si un importe falta o es inválido, o si el adelanto supera el total: un saldo negativo
// parecería correcto justo antes del error.
export function readBalanceCents(formData: FormData): number | null {
  const total = orderSchema.shape.total.safeParse(formData.get("total"));
  const deposit = orderSchema.shape.deposit.safeParse(formData.get("deposit"));
  if (!total.success || !deposit.success) return null;

  const balanceCents = solesToCents(total.data) - solesToCents(deposit.data);
  return balanceCents >= 0 ? balanceCents : null;
}
