import { loginSchema } from "@sincro/schemas";
import { Router } from "express";
import type { AuthController } from "../controllers/auth-controller.ts";
import { requireAuth } from "../middlewares/require-auth.ts";
import { validate } from "../middlewares/validate.ts";

export function createAuthRouter(controller: AuthController): Router {
  const router = Router();

  // La función intermedia entrega al controlador el tipo que produce el esquema. Pasar
  // controller.login directamente también compilaría con un esquema al que le falten campos.
  router.post("/login", validate(loginSchema), (req, res) => controller.login(req, res));
  router.post("/logout", controller.logout);
  router.get("/me", requireAuth, controller.me);

  return router;
}
