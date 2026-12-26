import { createConnection } from "../connection.ts";
import { seedDatabase } from "./seed.ts";

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error("Falta DATABASE_URL. Crea apps/api/.env a partir de .env.example.");
}

const connection = createConnection(url);
try {
  await seedDatabase(connection.prisma);
  const [userCount, orderCount] = await Promise.all([
    connection.prisma.usuario.count(),
    connection.prisma.pedido.count(),
  ]);
  console.log(`Datos de ejemplo listos. La base tiene ${userCount} talleres y ${orderCount} pedidos.`);
} finally {
  await connection.close();
}
