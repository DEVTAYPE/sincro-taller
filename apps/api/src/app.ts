import type { RespuestaSalud } from "@sincro/schemas";
import express, { type Express, type Response } from "express";

// Función y no instancia: cada prueba crea su propia app, sin abrir un puerto.
export function crearApp(): Express {
  const app = express();

  // Response<RespuestaSalud> hace que un cuerpo fuera del contrato no compile.
  app.get("/api/salud", (_req, res: Response<RespuestaSalud>) => {
    res.json({ estado: "ok" });
  });

  return app;
}
