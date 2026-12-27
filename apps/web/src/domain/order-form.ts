import { centsToSoles, MEASUREMENTS, orderSchema, solesToCents, type Measurements, type OrderResponse } from "@sincro/schemas";

// Arma lo que valida orderSchema. Cada campo se llama como la ruta de su error, por ejemplo
// "measurements.bust": el mensaje encuentra su campo, venga del esquema o de la API.
export function readOrderForm(formData: FormData) {
  const measurements: Measurements = {};
  for (const name of MEASUREMENTS) {
    const text = String(formData.get(`measurements.${name}`) ?? "").trim();
    // Solo se omite la vacía. «abc» da NaN, y es el esquema quien lo rechaza con su mensaje:
    // filtrarlo aquí perdería la medida sin avisar. Las letras se miran aparte porque Number lee «1e2»
    // como 100.
    if (text) measurements[name] = /[a-z]/i.test(text) ? Number.NaN : Number(text);
  }
  return { ...Object.fromEntries(formData), measurements };
}

// Lo contrario, para editar: el texto que muestra cada campo, según su nombre.
export function toFormValues(order: OrderResponse): Record<string, string> {
  const values: Record<string, string> = {
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    garment: order.garment,
    dueDate: order.dueDate,
    total: centsToSoles(order.totalCents),
    deposit: centsToSoles(order.depositCents),
    notes: order.notes ?? "",
  };
  for (const [name, value] of Object.entries(order.measurements)) values[`measurements.${name}`] = String(value);
  return values;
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
