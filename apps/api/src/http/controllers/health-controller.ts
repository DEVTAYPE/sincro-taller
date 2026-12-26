import type { HealthResponse } from "@sincro/schemas";
import type { Request, Response } from "express";

// Response<HealthResponse> hace que un cuerpo fuera del contrato no compile.
export function getHealth(_req: Request, res: Response<HealthResponse>): void {
  res.json({ status: "ok" });
}
