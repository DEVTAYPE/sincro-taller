import connectPgSimple from "connect-pg-simple";
import type { CookieOptions, Request, RequestHandler } from "express";
import session, { type Store } from "express-session";
import type { Pool } from "pg";
import { ErrorHttp } from "./error-handler.ts";

declare module "express-session" {
  interface SessionData {
    usuarioId: string;
  }
}

export interface ConfiguracionCookie {
  secreto: string;
  segura: boolean;
}

export const NOMBRE_COOKIE = "sesion";
const SIETE_DIAS_MS = 7 * 24 * 60 * 60 * 1000;

// Los comparten la sesión y el logout: el navegador solo borra la cookie si coinciden.
export function atributosCookie({ segura }: ConfiguracionCookie) {
  return { path: "/", httpOnly: true, sameSite: "lax", secure: segura } satisfies CookieOptions;
}

const AlmacenPg = connectPgSimple(session);

// Lo usan el servidor y las pruebas, para que ambos guarden las sesiones igual.
export function crearAlmacenSesiones(pool: Pool) {
  return new AlmacenPg({
    pool,
    tableName: "Sesion",
    // Sin esto, cada petición alargaría la sesión: debe durar 7 días desde que se inició.
    disableTouch: true,
  });
}

export function crearSesion(almacen: Store, cookie: ConfiguracionCookie): RequestHandler {
  return session({
    name: NOMBRE_COOKIE,
    secret: cookie.secreto,
    store: almacen,
    // Quien no inicia sesión no recibe cookie ni ocupa una fila.
    resave: false,
    saveUninitialized: false,
    cookie: { ...atributosCookie(cookie), maxAge: SIETE_DIAS_MS },
  });
}

// Devuelve string y no string | undefined: Prisma ignora un filtro undefined, y la
// consulta traería datos de todos los talleres.
export function obtenerUsuarioId(req: Pick<Request, "session">): string {
  const { usuarioId } = req.session;
  if (!usuarioId) throw new ErrorHttp(401, "Debes iniciar sesión");
  return usuarioId;
}

export const requiereAuth: RequestHandler = (req, _res, next) => {
  obtenerUsuarioId(req);
  next();
};
