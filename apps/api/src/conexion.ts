import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import { PrismaClient } from "./generado/client.ts";

export interface Conexion {
  pool: pg.Pool;
  prisma: PrismaClient;
  cerrar: () => Promise<void>;
}

// El pool se crea aquí y no dentro de Prisma para compartirlo con las sesiones.
export function crearConexion(url: string): Conexion {
  const pool = new pg.Pool({ connectionString: url });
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
