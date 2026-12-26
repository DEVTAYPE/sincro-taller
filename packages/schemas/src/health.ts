import { z } from "zod";

// Literal y no z.string(): cualquier valor distinto de "ok" debe ser inválido.
export const healthResponseSchema = z.object({
  status: z.literal("ok"),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;
