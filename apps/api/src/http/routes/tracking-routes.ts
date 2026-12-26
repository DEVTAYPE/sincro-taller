import { Router } from "express";
import type { OrderController } from "../controllers/order-controller.ts";

// Aparte de los pedidos, que exigen sesión en todo su enrutador: esta ruta es pública.
export function createTrackingRouter(controller: OrderController): Router {
  const router = Router();

  router.get("/:token", controller.track);

  return router;
}
