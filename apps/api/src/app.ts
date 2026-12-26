import express, { type Express } from "express";
import type { Store } from "express-session";
import { createAuthService } from "./application/auth-service.ts";
import { createOrderService } from "./application/order-service.ts";
import type { OrderRepository } from "./application/ports/order-repository.ts";
import type { UserRepository } from "./application/ports/user-repository.ts";
import { createAuthController } from "./http/controllers/auth-controller.ts";
import { getHealth } from "./http/controllers/health-controller.ts";
import { createOrderController } from "./http/controllers/order-controller.ts";
import { errorHandler, notFoundHandler } from "./http/middlewares/error-handler.ts";
import { createSessionMiddleware, type CookieConfig } from "./http/middlewares/session.ts";
import { createAuthRouter } from "./http/routes/auth-routes.ts";
import { createOrderRouter } from "./http/routes/order-routes.ts";
import { createTrackingRouter } from "./http/routes/tracking-routes.ts";

export interface Dependencies {
  users: UserRepository;
  orders: OrderRepository;
  sessionStore: Store;
  cookie: CookieConfig;
  allowSimulatedFailure: boolean;
}

// Función y no instancia: cada prueba crea su propia app con sus dependencias, sin abrir un puerto.
export function createApp({ users, orders, sessionStore, cookie, allowSimulatedFailure }: Dependencies): Express {
  const app = express();

  // Antes de la sesión: debe responder aunque la base de datos no esté disponible.
  app.get("/api/health", getHealth);

  app.use(express.json());
  app.use(createSessionMiddleware(sessionStore, cookie));

  const authService = createAuthService({ users });
  app.use("/api/auth", createAuthRouter(createAuthController({ authService, cookie })));

  const orderController = createOrderController({ orderService: createOrderService({ orders }) });
  app.use("/api/orders", createOrderRouter(orderController, { allowSimulatedFailure }));
  app.use("/api/tracking", createTrackingRouter(orderController));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
