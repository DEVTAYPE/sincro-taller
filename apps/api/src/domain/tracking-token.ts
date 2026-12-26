import { randomBytes } from "node:crypto";

// Aleatorio y no derivado del id: conocer un enlace no permite deducir otro.
export function generateTrackingToken(): string {
  return randomBytes(32).toString("base64url");
}

// Descarta lo que no pudo salir de generateTrackingToken antes de consultar la base:
// PostgreSQL rechaza algunos caracteres, y eso sería un error 500.
export function isTrackingToken(text: string): boolean {
  return /^[\w-]{43}$/.test(text);
}
