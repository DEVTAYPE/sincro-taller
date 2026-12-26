import {
  orderQuerySchema,
  type OrderInput,
  type OrderListResponse,
  type OrderResponse,
  type StatusChangeInput,
  type TrackingResponse,
} from "@sincro/schemas";
import type { Request, Response } from "express";
import type { OrderService } from "../../application/order-service.ts";
import { getUserId } from "../middlewares/require-auth.ts";

interface OrderParams {
  id: string;
}

export type OrderController = ReturnType<typeof createOrderController>;

export function createOrderController({ orderService }: { orderService: OrderService }) {
  return {
    // Se leen aquí y no con validate: Express 5 no permite reemplazar req.query. Este esquema
    // nunca falla, así que no hay un 400 que responder.
    list: async (req: Request, res: Response<OrderListResponse>): Promise<void> => {
      res.json(await orderService.list({ userId: getUserId(req), query: orderQuerySchema.parse(req.query) }));
    },

    get: async (req: Request<OrderParams>, res: Response<OrderResponse>): Promise<void> => {
      res.json(await orderService.get({ userId: getUserId(req), id: req.params.id }));
    },

    create: async (req: Request<Request["params"], OrderResponse, OrderInput>, res: Response<OrderResponse>): Promise<void> => {
      res.status(201).json(await orderService.create({ userId: getUserId(req), order: req.body }));
    },

    update: async (req: Request<OrderParams, OrderResponse, OrderInput>, res: Response<OrderResponse>): Promise<void> => {
      res.json(await orderService.update({ userId: getUserId(req), id: req.params.id, order: req.body }));
    },

    delete: async (req: Request<OrderParams>, res: Response): Promise<void> => {
      await orderService.delete({ userId: getUserId(req), id: req.params.id });
      res.status(204).end();
    },

    advanceStatus: async (req: Request<OrderParams, OrderResponse, StatusChangeInput>, res: Response<OrderResponse>): Promise<void> => {
      res.json(await orderService.advanceStatus({ userId: getUserId(req), id: req.params.id, status: req.body.status }));
    },

    // Sin getUserId: es la única consulta pública.
    track: async (req: Request<{ token: string }>, res: Response<TrackingResponse>): Promise<void> => {
      res.json(await orderService.track(req.params.token));
    },
  };
}
