import type { RespuestaSalud } from "@sincro/schemas";
import express, { type Express, type Response } from "express";
import type { Store } from "express-session";
import { manejoErrores, rutaNoEncontrada } from "./http/middlewares/error-handler.ts";
import { crearSesion, type ConfiguracionCookie } from "./http/middlewares/session.ts";
import { crearRutasAuth } from "./http/routes/auth-routes.ts";
import type { PrismaClient } from "./infrastructure/database/generated/client.ts";

export interface Dependencias {
  prisma: PrismaClient;
  almacenSesiones: Store;
  cookie: ConfiguracionCookie;
}

// Función y no instancia: cada prueba crea su propia app con sus dependencias, sin abrir un puerto.
export function crearApp({ prisma, almacenSesiones, cookie }: Dependencias): Express {
  const app = express();

  // Antes de la sesión: debe responder aunque la base de datos no esté disponible.
  // Response<RespuestaSalud> hace que un cuerpo fuera del contrato no compile.
  app.get("/api/salud", (_req, res: Response<RespuestaSalud>) => {
    res.json({ estado: "ok" });
  });

  app.use(express.json());
  app.use(crearSesion(almacenSesiones, cookie));

  app.use("/api/auth", crearRutasAuth(prisma, cookie));

  app.use(rutaNoEncontrada);
  app.use(manejoErrores);

  return app;
}
