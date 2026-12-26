import type { Express } from "express";
import { afterAll, beforeEach, inject } from "vitest";
import { crearApp } from "../app.ts";
import { crearAlmacenSesiones, type ConfiguracionCookie } from "../http/middlewares/session.ts";
import { crearConexion } from "../infrastructure/database/connection.ts";
import type { PrismaClient } from "../infrastructure/database/generated/client.ts";

export interface AppConBase {
  app: Express;
  prisma: PrismaClient;
  vaciarTablas: () => Promise<void>;
}

const COOKIE: ConfiguracionCookie = { secreto: "solo-para-pruebas", segura: false };

// Se llama dentro de un describe: cada uno de sus casos empieza con las tablas vacías.
export function crearAppConBase(cookie: ConfiguracionCookie = COOKIE): AppConBase {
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
    app: crearApp({ prisma, almacenSesiones, cookie }),
    prisma,
    vaciarTablas,
  };
}
