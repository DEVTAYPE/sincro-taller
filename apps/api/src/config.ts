import type { ConfiguracionCookie } from "./http/middlewares/session.ts";

export interface Configuracion {
  databaseUrl: string;
  cookie: ConfiguracionCookie;
  puerto: number;
}

// Reúne todos los problemas para corregirlos de una vez. Nombra la variable, pero no
// muestra su contenido: podría ser un secreto.
export function leerConfiguracion(entorno: NodeJS.ProcessEnv): Configuracion {
  const {
    DATABASE_URL: databaseUrl = "",
    SESSION_SECRET: secreto = "",
    COOKIE_SECURE: segura = "false",
    PORT = "3000",
  } = entorno;
  const puerto = Number(PORT);

  const problemas: string[] = [];
  if (!databaseUrl) problemas.push("Falta DATABASE_URL.");
  if (!secreto) problemas.push("Falta SESSION_SECRET.");
  if (segura !== "true" && segura !== "false") problemas.push("COOKIE_SECURE debe ser true o false.");
  if (!PORT || !Number.isInteger(puerto) || puerto < 0 || puerto > 65535) problemas.push("PORT debe ser un número de puerto.");

  if (problemas.length > 0) {
    throw new Error(`La API no puede arrancar. ${problemas.join(" ")} Revisa apps/api/.env con la ayuda de .env.example.`);
  }
  return { databaseUrl, cookie: { secreto, segura: segura === "true" }, puerto };
}
