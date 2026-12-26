import type { CookieConfig } from "./http/middlewares/session.ts";

export interface Config {
  databaseUrl: string;
  cookie: CookieConfig;
  allowSimulatedFailure: boolean;
  port: number;
}

// Reúne todos los problemas para corregirlos de una vez. Nombra la variable, pero no
// muestra su contenido: podría ser un secreto.
export function readConfig(env: NodeJS.ProcessEnv): Config {
  const {
    DATABASE_URL: databaseUrl = "",
    SESSION_SECRET: secret = "",
    COOKIE_SECURE: secure = "false",
    ALLOW_SIMULATED_FAILURE: simulatedFailure = "false",
    PORT = "3000",
  } = env;
  const port = Number(PORT);

  const problems: string[] = [];
  if (!databaseUrl) problems.push("Falta DATABASE_URL.");
  if (!secret) problems.push("Falta SESSION_SECRET.");
  if (secure !== "true" && secure !== "false") problems.push("COOKIE_SECURE debe ser true o false.");
  if (simulatedFailure !== "true" && simulatedFailure !== "false") problems.push("ALLOW_SIMULATED_FAILURE debe ser true o false.");
  if (!PORT || !Number.isInteger(port) || port < 0 || port > 65535) problems.push("PORT debe ser un número de puerto.");

  if (problems.length > 0) {
    throw new Error(`La API no puede arrancar. ${problems.join(" ")} Revisa apps/api/.env con la ayuda de .env.example.`);
  }
  return { databaseUrl, cookie: { secret, secure: secure === "true" }, allowSimulatedFailure: simulatedFailure === "true", port };
}
