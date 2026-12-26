import type { Esquema } from "@sincro/schemas";
import type { NextFunction } from "express";
import { ErrorHttp } from "./error-handler.ts";

// El tipo T llega a los manejadores siguientes: en ellos req.body ya está tipado. De la
// petición solo se declara body: con Request completo se perdería el tipo de req.params.
export function validar<T>(esquema: Esquema<T>) {
  return (req: { body: T }, _res: unknown, next: NextFunction): void => {
    // Sin cuerpo, Express deja undefined; con {} se obtiene un mensaje por campo.
    const resultado = esquema.safeParse(req.body ?? {});
    if (!resultado.success) {
      const errores: Record<string, string> = {};
      for (const { path, message } of resultado.error.issues) {
        // Un solo mensaje por campo: el primero. Sin ruta, el fallo no es de un campo.
        if (path.length > 0) errores[path.join(".")] ??= message;
      }
      throw new ErrorHttp(400, "Revisa los datos ingresados", errores);
    }
    // Se usa el resultado y no lo recibido: viene normalizado y sin campos desconocidos.
    req.body = resultado.data;
    next();
  };
}
