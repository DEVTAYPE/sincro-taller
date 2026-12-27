import { z } from "zod";
import { solesToCents } from "./money.ts";

// En el orden del ciclo: solo se avanza al siguiente.
export const ORDER_STATUSES = ["PENDING", "CUTTING", "FITTING", "READY", "DELIVERED"] as const;

const orderStatusSchema = z.enum(ORDER_STATUSES, "Elige un estado válido");

export type OrderStatus = z.infer<typeof orderStatusSchema>;

// En el orden en que se muestran.
export const MEASUREMENTS = ["bust", "waist", "hips", "length", "neck", "chest", "shoulder", "sleeve", "rise"] as const;
const MEASUREMENT_RANGE = "Ingresa una medida entre 1 y 300 cm";

// En centímetros. Cada prenda pide medidas distintas: ninguna es obligatoria, pero una clave
// desconocida es un error. Descartarla perdería el dato sin avisar.
export const measurementsSchema = z.partialRecord(
  z.enum(MEASUREMENTS),
  z.number("Ingresa la medida en números y sin comas, como 68.5").min(1, MEASUREMENT_RANGE).max(300, MEASUREMENT_RANGE),
  "Revisa las medidas",
);

export type Measurements = z.infer<typeof measurementsSchema>;

// PostgreSQL no admite el carácter nulo en un texto: guardarlo o buscarlo daría un error 500.
function cleanText(value: string): string {
  return value.replaceAll("\0", "").trim();
}

function requiredText(missing: string) {
  return z.string(missing).overwrite(cleanText).min(1, missing);
}

// En soles y como texto, tal como se escribe en el formulario: un número ya podría traer un
// error de redondeo. Quien lo guarda lo convierte con solesToCents. Sin comas: habría que adivinar si
// «1,200» son mil doscientos soles o uno con veinte.
function amount(missing: string, invalid: string) {
  return z
    .string({ error: ({ input }) => (input === undefined ? missing : invalid) })
    .trim()
    .min(1, { error: missing, abort: true })
    .regex(/^\d+(\.\d{1,2})?$/, { error: invalid, abort: true });
}

const INVALID_YEAR = "El año debe estar entre 2000 y 2099";

// Cabe con holgura en la columna, un entero de 32 bits.
const MAX_TOTAL_CENTS = 99_999_999;

// Cada "pipe" corta en el primer fallo, para dar un solo mensaje por campo. Con "abort", Zod
// también omitiría la regla del adelanto: solo lo usan los importes, que sin ser válidos no
// se pueden comparar.
const orderFields = z.object({
  customerName: requiredText("Ingresa el nombre del cliente").max(100, "El nombre no puede superar los 100 caracteres"),
  // De 6 a 15 dígitos, con un "+" inicial opcional: hay clientes con número fijo o extranjero.
  customerPhone: requiredText("Ingresa el teléfono del cliente").pipe(
    z.string().regex(/^\+?\d([ -]?\d){5,14}$/, "Ingresa un teléfono de 6 a 15 dígitos, separados solo por un espacio o un guion"),
  ),
  garment: requiredText("Ingresa la prenda").max(100, "La prenda no puede superar los 100 caracteres"),
  measurements: measurementsSchema,
  // Texto y no Date: con hora, la zona horaria podría moverla de día. Solo años 20xx: en un
  // campo de fecha, escribir el año "26" produce 0026. También admite años de 5 o 6 cifras, que se
  // revisan antes: z.iso.date respondería que la fecha no existe.
  dueDate: z
    .string("Ingresa la fecha de entrega")
    .min(1, "Ingresa la fecha de entrega")
    .pipe(z.string().regex(/^(?!\d{5})/, INVALID_YEAR))
    .pipe(z.iso.date("Ingresa una fecha que exista, con día, mes y año"))
    .pipe(z.string().startsWith("20", INVALID_YEAR)),
  total: amount("Ingresa el total", "Ingresa el total sin comas y con máximo 2 decimales, como 1200.50")
    .refine((total) => solesToCents(total) > 0, "El total debe ser mayor que cero")
    .refine((total) => solesToCents(total) <= MAX_TOTAL_CENTS, "El total no puede superar S/ 999999.99"),
  // Obligatorio aunque sea 0: con un valor por defecto, una edición que lo olvide lo borraría.
  deposit: amount("Ingresa el adelanto. Si no hubo, escribe 0", "Ingresa el adelanto sin comas y con máximo 2 decimales, como 100.50"),
  notes: z
    .string("Revisa las notas")
    .overwrite(cleanText)
    .max(1000, "Las notas no pueden superar los 1000 caracteres")
    .nullish()
    .transform((notes) => notes || null),
});

const amountFields = orderFields.pick({ total: true, deposit: true });

// Lo usan el formulario y la API, para crear y para editar.
export const orderSchema = orderFields.refine(({ total, deposit }) => solesToCents(deposit) <= solesToCents(total), {
  path: ["deposit"],
  error: "El adelanto no puede superar el total",
  // Sin "when", Zod omite esta regla si falla cualquier otro campo, y el aviso del adelanto
  // recién aparecería en el segundo intento.
  when: ({ value }) => amountFields.safeParse(value).success,
});

export type OrderInput = z.infer<typeof orderSchema>;

export const statusChangeSchema = z.object({ status: orderStatusSchema });

export type StatusChangeInput = z.infer<typeof statusChangeSchema>;

// Parámetros del listado y de la URL de la web. Nunca falla: cada parámetro ausente o
// inválido vuelve a su valor predeterminado, sin afectar a los demás.
export const orderQuerySchema = z.object({
  status: orderStatusSchema.optional().catch(undefined),
  q: z.string().overwrite(cleanText).catch(""),
  page: z.coerce.number().int().min(1).catch(1),
});

export type OrderQuery = z.infer<typeof orderQuerySchema>;

export const orderResponseSchema = z.object({
  id: z.uuid(),
  customerName: z.string(),
  customerPhone: z.string(),
  garment: z.string(),
  measurements: measurementsSchema,
  dueDate: z.iso.date(),
  totalCents: z.int(),
  depositCents: z.int(),
  balanceCents: z.int(),
  status: orderStatusSchema,
  trackingToken: z.string(),
  notes: z.string().nullable(),
});

export type OrderResponse = z.infer<typeof orderResponseSchema>;

export const orderListResponseSchema = z.object({
  orders: z.array(orderResponseSchema),
  // Pedidos que cumplen los filtros, no solo los de esta página.
  total: z.int(),
  page: z.int(),
  totalPages: z.int(),
});

export type OrderListResponse = z.infer<typeof orderListResponseSchema>;

// Lo único que ve el cliente final. Se eligen los campos: uno nuevo del pedido no aparece aquí.
export const trackingResponseSchema = orderResponseSchema.pick({
  garment: true,
  status: true,
  dueDate: true,
  balanceCents: true,
});

export type TrackingResponse = z.infer<typeof trackingResponseSchema>;
