import { crearConexion } from "../conexion.ts";
import { sembrar } from "./sembrar.ts";

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error("Falta DATABASE_URL. Crea apps/api/.env a partir de .env.example.");
}

const conexion = crearConexion(url);
try {
  await sembrar(conexion.prisma);
  const [talleres, pedidos] = await Promise.all([
    conexion.prisma.usuario.count(),
    conexion.prisma.pedido.count(),
  ]);
  console.log(`Datos de ejemplo listos. La base tiene ${talleres} talleres y ${pedidos} pedidos.`);
} finally {
  await conexion.cerrar();
}
