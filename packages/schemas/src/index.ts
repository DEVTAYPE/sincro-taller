import { z } from "zod";

// Literal y no z.string(): cualquier valor distinto de "ok" debe ser inválido.
export const healthResponseSchema = z.object({
  estado: z.literal("ok"),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;

export const loginSchema = z.object({
  // El formato se revisa después de normalizar y solo si hay texto: así un correo vacío
  // da un único mensaje y uno con espacios alrededor es válido.
  email: z
    .string("Ingresa tu correo")
    .trim()
    .toLowerCase()
    .min(1, "Ingresa tu correo")
    .pipe(z.email("Ingresa un correo válido")),
  // Sin recortar ni exigir longitud: esa regla corresponde al registro.
  password: z.string("Ingresa tu contraseña").min(1, "Ingresa tu contraseña"),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const sessionUserSchema = z.object({
  id: z.uuid(),
  email: z.email(),
  nombreTaller: z.string(),
});

export type SessionUser = z.infer<typeof sessionUserSchema>;

// Forma única de los errores de la API. "errores" va de campo a mensaje y queda vacío
// si el fallo no corresponde a ningún campo.
export const errorResponseSchema = z.object({
  mensaje: z.string(),
  errores: z.record(z.string(), z.string()),
});

export type ErrorResponse = z.infer<typeof errorResponseSchema>;

// Permite que la API reciba cualquier esquema sin depender de Zod directamente.
export type Schema<T> = z.ZodType<T>;
