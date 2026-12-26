import type { ErrorResponse } from "@sincro/schemas";
import type { ErrorRequestHandler, RequestHandler, Response } from "express";

// Error previsto: su mensaje se muestra a quien usa la aplicación.
export class HttpError extends Error {
  readonly statusCode: number;
  readonly errors: Record<string, string>;

  constructor(statusCode: number, message: string, errors: Record<string, string> = {}) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

// Express marca con un "status" 4xx las peticiones que no puede leer: JSON mal formado,
// cuerpo demasiado grande o URL mal codificada. Su mensaje es técnico y en inglés.
function isUnreadableRequest(error: unknown): error is { status: number } {
  return (
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    typeof error.status === "number" &&
    error.status >= 400 &&
    error.status < 500
  );
}

function toHttpError(error: unknown): HttpError {
  if (error instanceof HttpError) return error;
  if (isUnreadableRequest(error)) {
    return new HttpError(error.status, "No pudimos leer los datos enviados");
  }
  // El detalle queda en el registro del servidor y nunca en la respuesta.
  console.error(error);
  return new HttpError(500, "Ocurrió un error inesperado. Inténtalo de nuevo");
}

export const notFoundHandler: RequestHandler = () => {
  throw new HttpError(404, "No encontramos lo que buscas");
};

// Único lugar que escribe respuestas de error. Express lo reconoce por sus cuatro parámetros.
export const errorHandler: ErrorRequestHandler = (error, _req, res: Response<ErrorResponse>, next) => {
  // Con la respuesta ya empezada no se puede cambiar: Express corta la conexión.
  if (res.headersSent) {
    next(error);
    return;
  }
  const { statusCode, message, errors } = toHttpError(error);
  res.status(statusCode).json({ mensaje: message, errores: errors });
};
