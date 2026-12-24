import { z } from "zod";

// Literal y no z.string(): cualquier valor distinto de "ok" debe ser inválido.
export const respuestaSaludSchema = z.object({
  estado: z.literal("ok"),
});

export type RespuestaSalud = z.infer<typeof respuestaSaludSchema>;
