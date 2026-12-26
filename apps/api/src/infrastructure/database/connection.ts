import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import { PrismaClient } from "./generated/client.ts";

export interface Connection {
  pool: pg.Pool;
  prisma: PrismaClient;
  close: () => Promise<void>;
}

const TIMEOUT_MS = 5_000;

// El pool se crea aquí y no dentro de Prisma para compartirlo con las sesiones.
export function createConnection(url: string, timeoutMs = TIMEOUT_MS): Connection {
  const pool = new pg.Pool({
    connectionString: url,
    // pg espera sin límite por defecto: con la base bloqueada, la API no respondería nunca.
    // El primero cubre la conexión; el segundo, una ya abierta que deja de contestar.
    connectionTimeoutMillis: timeoutMs,
    query_timeout: timeoutMs,
  });
  // Sin este manejador, perder una conexión en reposo cerraría el proceso.
  pool.on("error", (error) => {
    console.error("Se perdió una conexión con la base de datos:", error.message);
  });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

  return {
    pool,
    prisma,
    close: async () => {
      // Prisma no cierra un pool que recibió de fuera.
      await prisma.$disconnect();
      await pool.end();
    },
  };
}
