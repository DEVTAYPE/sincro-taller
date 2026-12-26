import { randomBytes } from "node:crypto";

// Aleatorio y no derivado del id: conocer un enlace no permite deducir otro.
export function generateTrackingToken(): string {
  return randomBytes(32).toString("base64url");
}
