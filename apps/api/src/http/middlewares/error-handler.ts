import type { ErrorResponse } from "@sincro/schemas";
import type { ErrorRequestHandler, RequestHandler, Response } from "express";
import {
  InvalidCredentialsError,
  InvalidTrackingLinkError,
  OrderNotFoundError,
  StatusChangeNotAllowedError,
} from "../../domain/errors.ts";
import { HttpError } from "../http-error.ts";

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
  // Los servicios no conocen HTTP: aquí se decide el código de cada uno de sus errores.
  if (error instanceof InvalidCredentialsError) return new HttpError(401, error.message);
  if (error instanceof OrderNotFoundError || error instanceof InvalidTrackingLinkError) return new HttpError(404, error.message);
  if (error instanceof StatusChangeNotAllowedError) return new HttpError(409, error.message);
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
  res.status(statusCode).json({ message, errors });
};
