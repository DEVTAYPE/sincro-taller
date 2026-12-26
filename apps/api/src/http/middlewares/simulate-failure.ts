import type { NextFunction, Request } from "express";

// Permite demostrar cómo la web revierte un cambio de estado. Lanza un Error común y no un
// HttpError: así recorre el mismo camino que un fallo real y la respuesta es idéntica.
export function simulateFailure({ allowed }: { allowed: boolean }) {
  // Solo declara lo que usa, como validate: con Request completo, el controlador que va
  // después perdería el tipo del cuerpo.
  return (req: Pick<Request, "get">, _res: unknown, next: NextFunction): void => {
    if (allowed && req.get("X-Simulate-Failure") === "1") {
      throw new Error("Fallo simulado con el encabezado X-Simulate-Failure.");
    }
    next();
  };
}
