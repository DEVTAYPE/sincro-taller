import { readFileSync } from "node:fs";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createAppWithDatabase } from "../../../testing/create-app-with-database.ts";
import { EstadoPedido } from "../generated/enums.ts";
import { seedDatabase } from "./seed.ts";

// Se leen de .env.example y no de example-workshops.ts: así la prueba falla si la documentación queda vieja.
function documentedCredentials(): { email: string; password: string }[] {
  const text = readFileSync(new URL("../../../../.env.example", import.meta.url), "utf8");
  return [...text.matchAll(/^#\s+(\S+@\S+)\s+\/\s+(\S+)$/gm)].map(([, email = "", password = ""]) => ({ email, password }));
}

describe("semilla", () => {
  const { app, prisma, truncateTables } = createAppWithDatabase();

  beforeEach(async () => {
    await seedDatabase(prisma);
  });

  // Todas las columnas: detecta cualquier cambio, no solo filas de más.
  async function readAll() {
    return {
      users: await prisma.usuario.findMany({ orderBy: { id: "asc" } }),
      orders: await prisma.pedido.findMany({ orderBy: { id: "asc" } }),
    };
  }

  async function readTokens(): Promise<string[]> {
    const orders = await prisma.pedido.findMany({ select: { tokenSeguimiento: true } });
    return orders.map(({ tokenSeguimiento }) => tokenSeguimiento);
  }

  it("crea 2 talleres y 25 pedidos: 5 por estado y los cinco estados en cada taller", async () => {
    const { users, orders } = await readAll();

    expect(users).toHaveLength(2);
    expect(orders).toHaveLength(25);
    for (const status of Object.values(EstadoPedido)) {
      const ordersInStatus = orders.filter((order) => order.estado === status);
      expect(ordersInStatus, status).toHaveLength(5);
      expect(new Set(ordersInStatus.map(({ usuarioId }) => usuarioId)).size, status).toBe(2);
    }
  });

  it("los importes son enteros en céntimos y ningún adelanto supera el total", async () => {
    const { orders } = await readAll();

    for (const { clienteNombre, totalCentimos, adelantoCentimos } of orders) {
      expect(Number.isInteger(totalCentimos) && Number.isInteger(adelantoCentimos), clienteNombre).toBe(true);
      expect(adelantoCentimos, clienteNombre).toBeGreaterThanOrEqual(0);
      expect(adelantoCentimos, clienteNombre).toBeLessThanOrEqual(totalCentimos);
    }
  });

  it("repetirla no duplica ni cambia nada, tampoco un pedido modificado", async () => {
    const order = await prisma.pedido.findFirstOrThrow({ where: { estado: "PENDIENTE" } });
    await prisma.pedido.update({ where: { id: order.id }, data: { estado: "EN_CORTE" } });
    const before = await readAll();

    await seedDatabase(prisma);

    expect(await readAll()).toEqual(before);
  });

  it("repetirla reconoce a un taller que cambió de correo", async () => {
    await prisma.usuario.update({ where: { email: "rosa@taller.test" }, data: { email: "rosa.nueva@taller.test" } });
    const before = await readAll();

    await seedDatabase(prisma);

    expect(await readAll()).toEqual(before);
  });

  it("los tokens de seguimiento son distintos entre sí y en cada base nueva", async () => {
    const firstTokens = await readTokens();
    await truncateTables();
    await seedDatabase(prisma);
    const secondTokens = await readTokens();

    // 50 valores únicos: ninguno se repite dentro de una carga ni entre las dos.
    expect(new Set([...firstTokens, ...secondTokens]).size).toBe(50);
  });

  it("las credenciales documentadas en .env.example inician sesión", async () => {
    const credentials = documentedCredentials();
    expect(credentials).toHaveLength(2);

    for (const data of credentials) {
      const response = await request(app).post("/api/auth/login").send(data);

      expect(response.status, data.email).toBe(200);
      expect(response.body.email).toBe(data.email);
    }
  });
});
