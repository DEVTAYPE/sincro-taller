import type { Express } from "express";
import session from "express-session";
import { createApp } from "../app.ts";
import { createConnection } from "../infrastructure/database/connection.ts";
import { createPrismaOrderRepository } from "../infrastructure/database/prisma-order-repository.ts";
import { createPrismaUserRepository } from "../infrastructure/database/prisma-user-repository.ts";

// En el puerto 1 no hay ningún servidor: la conexión se rechaza al instante.
const UNREACHABLE_URL = "postgresql://nadie@localhost:1/ninguna";
// Más corto que el real, para no esperar segundos en cada prueba.
const TIMEOUT_MS = 300;

// La conexión es perezosa: solo falla si la ruta llega a consultar la base. Así estas
// pruebas también demuestran que la respuesta no depende de ella.
export function createAppWithoutDatabase(url = UNREACHABLE_URL): Express {
  const { prisma } = createConnection(url, TIMEOUT_MS);
  return createApp({
    users: createPrismaUserRepository(prisma),
    orders: createPrismaOrderRepository(prisma),
    sessionStore: new session.MemoryStore(),
    cookie: { secret: "solo-para-pruebas", secure: false },
    allowSimulatedFailure: false,
  });
}
