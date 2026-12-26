import { orderResponseSchema, orderSchema, statusChangeSchema } from "@sincro/schemas";
import { Router } from "express";
import { OrderNotFoundError } from "../../domain/errors.ts";
import type { OrderController } from "../controllers/order-controller.ts";
import { requireAuth } from "../middlewares/require-auth.ts";
import { simulateFailure } from "../middlewares/simulate-failure.ts";
import { validate } from "../middlewares/validate.ts";

interface Options {
  allowSimulatedFailure: boolean;
}

export function createOrderRouter(controller: OrderController, { allowSimulatedFailure }: Options): Router {
  const router = Router();

  // En todo el enrutador: una ruta nueva no puede quedar pública por olvido.
  router.use(requireAuth);

  // PostgreSQL rechaza un id que no es un UUID, y eso sería un error 500.
  router.param("id", (_req, _res, next, id) => {
    if (!orderResponseSchema.shape.id.safeParse(id).success) throw new OrderNotFoundError();
    next();
  });

  router.get("/", controller.list);
  router.post("/", validate(orderSchema), (req, res) => controller.create(req, res));
  router.get("/:id", controller.get);
  router.put("/:id", validate(orderSchema), (req, res) => controller.update(req, res));
  router.delete("/:id", controller.delete);
  router.patch(
    "/:id/status",
    validate(statusChangeSchema),
    simulateFailure({ allowed: allowSimulatedFailure }),
    (req, res) => controller.advanceStatus(req, res),
  );

  return router;
}
