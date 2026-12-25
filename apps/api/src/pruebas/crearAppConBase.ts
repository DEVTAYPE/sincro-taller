import type { Express } from "express";
import { afterAll, beforeEach, inject } from "vitest";
import { crearApp } from "../app.ts";
import { crearConexion } from "../conexion.ts";
import type { PrismaClient } from "../generado/client.ts";
import { crearAlmacenSesiones } from "../sesion.ts";

export interface AppConBase {
  app: Express;
  prisma: PrismaClient;
  vaciarTablas: () => Promise<void>;
}

// Se llama dentro de un describe: cada uno de sus casos empieza con las tablas vacías.
export function crearAppConBase(): AppConBase {
  const { pool, prisma, cerrar } = crearConexion(inject("urlBaseDePruebas"));
  const almacenSesiones = crearAlmacenSesiones(pool);

  async function vaciarTablas(): Promise<void> {
    // Sin CASCADE: si una tabla nueva depende de estas, PostgreSQL falla y recuerda agregarla.
    await pool.query('TRUNCATE "Usuario", "Pedido", "Sesion"');
  }

  beforeEach(vaciarTablas);
  afterAll(async () => {
    almacenSesiones.close();
    await cerrar();
  });

  return {
    app: crearApp({ prisma, almacenSesiones, cookie: { secreto: "solo-para-pruebas", segura: false } }),
    prisma,
    vaciarTablas,
  };
}
