import { z } from "zod";

// Forma única de los errores de la API. "errors" va de campo a mensaje y queda vacío
// si el fallo no corresponde a ningún campo.
export const errorResponseSchema = z.object({
  message: z.string(),
  errors: z.record(z.string(), z.string()),
});

export type ErrorResponse = z.infer<typeof errorResponseSchema>;
