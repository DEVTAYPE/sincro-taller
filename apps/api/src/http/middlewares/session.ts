import connectPgSimple from "connect-pg-simple";
import type { CookieOptions, Request, RequestHandler } from "express";
import session, { type Store } from "express-session";
import type { Pool } from "pg";
import { HttpError } from "./error-handler.ts";

declare module "express-session" {
  interface SessionData {
    userId: string;
  }
}

export interface CookieConfig {
  secret: string;
  secure: boolean;
}

export const COOKIE_NAME = "session";
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

// Los comparten la sesión y el logout: el navegador solo borra la cookie si coinciden.
export function cookieAttributes({ secure }: CookieConfig) {
  return { path: "/", httpOnly: true, sameSite: "lax", secure } satisfies CookieOptions;
}

const PgStore = connectPgSimple(session);

// Lo usan el servidor y las pruebas, para que ambos guarden las sesiones igual.
export function createSessionStore(pool: Pool) {
  return new PgStore({
    pool,
    tableName: "Session",
    // Sin esto, cada petición alargaría la sesión: debe durar 7 días desde que se inició.
    disableTouch: true,
  });
}

export function createSessionMiddleware(store: Store, cookie: CookieConfig): RequestHandler {
  return session({
    name: COOKIE_NAME,
    secret: cookie.secret,
    store,
    // Quien no inicia sesión no recibe cookie ni ocupa una fila.
    resave: false,
    saveUninitialized: false,
    cookie: { ...cookieAttributes(cookie), maxAge: SEVEN_DAYS_MS },
  });
}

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
