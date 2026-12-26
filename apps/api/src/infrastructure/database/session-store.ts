import connectPgSimple from "connect-pg-simple";
import session from "express-session";
import type { Pool } from "pg";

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
