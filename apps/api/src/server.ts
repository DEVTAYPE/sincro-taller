import { createApp } from "./app.ts";
import { readConfig } from "./config.ts";
import { createSessionStore } from "./http/middlewares/session.ts";
import { createConnection } from "./infrastructure/database/connection.ts";

const { databaseUrl, cookie, port } = readConfig(process.env);
const connection = createConnection(databaseUrl);
const sessionStore = createSessionStore(connection.pool);

const server = createApp({ prisma: connection.prisma, sessionStore, cookie }).listen(port, (error) => {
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
