import type { z } from "zod";

export * from "./auth.ts";
export * from "./error.ts";
export * from "./health.ts";
export * from "./money.ts";
export * from "./order.ts";

// Permite que la API reciba cualquier esquema sin depender de Zod directamente.
export type Schema<T> = z.ZodType<T>;
