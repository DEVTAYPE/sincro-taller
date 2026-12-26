import type { RespuestaError } from "@sincro/schemas";
import type { ErrorRequestHandler, RequestHandler, Response } from "express";

// Error previsto: su mensaje se muestra a quien usa la aplicación.
export class ErrorHttp extends Error {
  readonly codigo: number;
  readonly errores: Record<string, string>;

  constructor(codigo: number, mensaje: string, errores: Record<string, string> = {}) {
    super(mensaje);
    this.codigo = codigo;
    this.errores = errores;
  }
}

// Express marca con un "status" 4xx las peticiones que no puede leer: JSON mal formado,
// cuerpo demasiado grande o URL mal codificada. Su mensaje es técnico y en inglés.
function esPeticionIlegible(error: unknown): error is { status: number } {
  return (
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    typeof error.status === "number" &&
    error.status >= 400 &&
    error.status < 500
  );
}

function aErrorHttp(error: unknown): ErrorHttp {
  if (error instanceof ErrorHttp) return error;
  if (esPeticionIlegible(error)) {
    return new ErrorHttp(error.status, "No pudimos leer los datos enviados");
  }
  // El detalle queda en el registro del servidor y nunca en la respuesta.
  console.error(error);
  return new ErrorHttp(500, "Ocurrió un error inesperado. Inténtalo de nuevo");
}

export const rutaNoEncontrada: RequestHandler = () => {
  throw new ErrorHttp(404, "No encontramos lo que buscas");
};

// Único lugar que escribe respuestas de error. Express lo reconoce por sus cuatro parámetros.
export const manejoErrores: ErrorRequestHandler = (error, _req, res: Response<RespuestaError>, next) => {
  // Con la respuesta ya empezada no se puede cambiar: Express corta la conexión.
  if (res.headersSent) {
    next(error);
    return;
  }
  const { codigo, message, errores } = aErrorHttp(error);
  res.status(codigo).json({ mensaje: message, errores });
};
