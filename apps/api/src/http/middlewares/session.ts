import type { CookieOptions, RequestHandler } from "express";
import session, { type Store } from "express-session";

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
