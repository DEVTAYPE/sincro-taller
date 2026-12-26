import { createApp } from "./app.ts";
import { readConfig } from "./config.ts";
import { createConnection } from "./infrastructure/database/connection.ts";
import { createPrismaOrderRepository } from "./infrastructure/database/prisma-order-repository.ts";
import { createPrismaUserRepository } from "./infrastructure/database/prisma-user-repository.ts";
import { createSessionStore } from "./infrastructure/database/session-store.ts";

const { databaseUrl, cookie, allowSimulatedFailure, port } = readConfig(process.env);
const connection = createConnection(databaseUrl);
const sessionStore = createSessionStore(connection.pool);
const users = createPrismaUserRepository(connection.prisma);
const orders = createPrismaOrderRepository(connection.prisma);

const server = createApp({ users, orders, sessionStore, cookie, allowSimulatedFailure }).listen(port, (error) => {
  // Express 5 entrega aquí los fallos de arranque, como un puerto ocupado.
  if (error) throw error;
  console.log(`API escuchando en http://localhost:${port}`);
});

// Al detenerla, termina las peticiones en curso antes de soltar la base de datos.
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    server.close(() => {
      sessionStore.close();
      void connection.close();
    });
  });
}
