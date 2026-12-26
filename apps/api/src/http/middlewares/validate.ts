import type { Schema } from "@sincro/schemas";
import type { NextFunction } from "express";
import { HttpError } from "./error-handler.ts";

// El tipo T llega a los manejadores siguientes: en ellos req.body ya está tipado. De la
// petición solo se declara body: con Request completo se perdería el tipo de req.params.
export function validate<T>(schema: Schema<T>) {
  return (req: { body: T }, _res: unknown, next: NextFunction): void => {
    // Sin cuerpo, Express deja undefined; con {} se obtiene un mensaje por campo.
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      const errors: Record<string, string> = {};
      for (const { path, message } of result.error.issues) {
        // Un solo mensaje por campo: el primero. Sin ruta, el fallo no es de un campo.
        if (path.length > 0) errors[path.join(".")] ??= message;
      }
      throw new HttpError(400, "Revisa los datos ingresados", errors);
    }
    // Se usa el resultado y no lo recibido: viene normalizado y sin campos desconocidos.
    req.body = result.data;
    next();
  };
}
