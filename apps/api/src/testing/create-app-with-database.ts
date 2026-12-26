import type { Express } from "express";
import { afterAll, beforeEach, inject } from "vitest";
import { createApp } from "../app.ts";
import type { CookieConfig } from "../http/middlewares/session.ts";
import { createConnection } from "../infrastructure/database/connection.ts";
import type { PrismaClient } from "../infrastructure/database/generated/client.ts";
import { createPrismaOrderRepository } from "../infrastructure/database/prisma-order-repository.ts";
import { createPrismaUserRepository } from "../infrastructure/database/prisma-user-repository.ts";
import { createSessionStore } from "../infrastructure/database/session-store.ts";

export interface AppWithDatabase {
  app: Express;
  prisma: PrismaClient;
  truncateTables: () => Promise<void>;
}

interface Options {
  cookie?: CookieConfig;
  allowSimulatedFailure?: boolean;
}

const COOKIE: CookieConfig = { secret: "solo-para-pruebas", secure: false };

// Se llama dentro de un describe: cada uno de sus casos empieza con las tablas vacías.
export function createAppWithDatabase({ cookie = COOKIE, allowSimulatedFailure = false }: Options = {}): AppWithDatabase {
  const { pool, prisma, close } = createConnection(inject("testDatabaseUrl"));
  const sessionStore = createSessionStore(pool);

  async function truncateTables(): Promise<void> {
    // Sin CASCADE: si una tabla nueva depende de estas, PostgreSQL falla y recuerda agregarla.
    await pool.query('TRUNCATE "User", "Order", "Session"');
  }

  beforeEach(truncateTables);
  afterAll(async () => {
    sessionStore.close();
    await close();
  });

  return {
    app: createApp({
      users: createPrismaUserRepository(prisma),
      orders: createPrismaOrderRepository(prisma),
      sessionStore,
      cookie,
      allowSimulatedFailure,
    }),
    prisma,
    truncateTables,
  };
}
