import type { Request, RequestHandler } from "express";
import { HttpError } from "../http-error.ts";

// Devuelve string y no string | undefined: Prisma ignora un filtro undefined, y la
// consulta traería datos de todos los talleres.
export function getUserId(req: Pick<Request, "session">): string {
  const { userId } = req.session;
  if (!userId) throw new HttpError(401, "Debes iniciar sesión");
  return userId;
}

export const requireAuth: RequestHandler = (req, _res, next) => {
  getUserId(req);
  next();
};
