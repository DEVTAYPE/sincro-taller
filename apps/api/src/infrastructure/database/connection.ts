import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import { PrismaClient } from "./generated/client.ts";

export interface Conexion {
  pool: pg.Pool;
  prisma: PrismaClient;
  cerrar: () => Promise<void>;
}

const LIMITE_MS = 5_000;

// El pool se crea aquí y no dentro de Prisma para compartirlo con las sesiones.
export function crearConexion(url: string, limiteMs = LIMITE_MS): Conexion {
  const pool = new pg.Pool({
    connectionString: url,
    // pg espera sin límite por defecto: con la base bloqueada, la API no respondería nunca.
    // El primero cubre la conexión; el segundo, una ya abierta que deja de contestar.
    connectionTimeoutMillis: limiteMs,
    query_timeout: limiteMs,
  });
  // Sin este manejador, perder una conexión en reposo cerraría el proceso.
  pool.on("error", (error) => {
    console.error("Se perdió una conexión con la base de datos:", error.message);
  });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

  return {
    pool,
    prisma,
    cerrar: async () => {
      // Prisma no cierra un pool que recibió de fuera.
      await prisma.$disconnect();
      await pool.end();
    },
  };
}
