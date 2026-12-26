import type { HealthResponse } from "@sincro/schemas";
import express, { type Express, type Response } from "express";
import type { Store } from "express-session";
import { errorHandler, notFoundHandler } from "./http/middlewares/error-handler.ts";
import { createSessionMiddleware, type CookieConfig } from "./http/middlewares/session.ts";
import { createAuthRouter } from "./http/routes/auth-routes.ts";
import type { PrismaClient } from "./infrastructure/database/generated/client.ts";

export interface Dependencies {
  prisma: PrismaClient;
  sessionStore: Store;
  cookie: CookieConfig;
}

// Función y no instancia: cada prueba crea su propia app con sus dependencias, sin abrir un puerto.
export function createApp({ prisma, sessionStore, cookie }: Dependencies): Express {
  const app = express();

  // Antes de la sesión: debe responder aunque la base de datos no esté disponible.
  // Response<HealthResponse> hace que un cuerpo fuera del contrato no compile.
  app.get("/api/health", (_req, res: Response<HealthResponse>) => {
    res.json({ status: "ok" });
  });

  app.use(express.json());
  app.use(createSessionMiddleware(sessionStore, cookie));

  app.use("/api/auth", createAuthRouter(prisma, cookie));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
