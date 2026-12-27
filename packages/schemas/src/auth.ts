import { z } from "zod";

export const loginSchema = z.object({
  // El formato se revisa después de normalizar y solo si hay texto: así un correo vacío
  // da un único mensaje y uno con espacios alrededor es válido.
  email: z
    .string("Ingresa tu correo")
    .trim()
    .toLowerCase()
    .min(1, "Ingresa tu correo")
    .pipe(z.email("Ingresa un correo válido, como nombre@ejemplo.com")),
  // Sin recortar ni exigir longitud: esa regla corresponde al registro.
  password: z.string("Ingresa tu contraseña").min(1, "Ingresa tu contraseña"),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const sessionUserSchema = z.object({
  id: z.uuid(),
  email: z.email(),
  workshopName: z.string(),
});

export type SessionUser = z.infer<typeof sessionUserSchema>;
