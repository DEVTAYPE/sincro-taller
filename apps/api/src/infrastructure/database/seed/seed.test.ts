import { readFileSync } from "node:fs";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createAppWithDatabase } from "../../../testing/create-app-with-database.ts";
import { seedDatabase } from "./seed.ts";

// Los de la especificación y no los del enum generado: así falla si un estado cambia de nombre.
const STATUSES = ["PENDING", "CUTTING", "FITTING", "READY", "DELIVERED"];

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
      users: await prisma.user.findMany({ orderBy: { id: "asc" } }),
      orders: await prisma.order.findMany({ orderBy: { id: "asc" } }),
    };
  }

  async function readTokens(): Promise<string[]> {
    const orders = await prisma.order.findMany({ select: { trackingToken: true } });
    return orders.map(({ trackingToken }) => trackingToken);
  }

  it("crea 2 talleres y 25 pedidos: 5 por estado y los cinco estados en cada taller", async () => {
    const { users, orders } = await readAll();

    expect(users).toHaveLength(2);
    expect(orders).toHaveLength(25);
    for (const status of STATUSES) {
      const ordersInStatus = orders.filter((order) => order.status === status);
      expect(ordersInStatus, status).toHaveLength(5);
      expect(new Set(ordersInStatus.map(({ userId }) => userId)).size, status).toBe(2);
    }
  });

  it("los importes son enteros en céntimos y ningún adelanto supera el total", async () => {
    const { orders } = await readAll();

    for (const { customerName, totalCents, depositCents } of orders) {
      expect(Number.isInteger(totalCents) && Number.isInteger(depositCents), customerName).toBe(true);
      expect(depositCents, customerName).toBeGreaterThanOrEqual(0);
      expect(depositCents, customerName).toBeLessThanOrEqual(totalCents);
    }
  });

  it("repetirla no duplica ni cambia nada, tampoco un pedido modificado", async () => {
    const order = await prisma.order.findFirstOrThrow({ where: { status: "PENDING" } });
    await prisma.order.update({ where: { id: order.id }, data: { status: "CUTTING" } });
    const before = await readAll();

    await seedDatabase(prisma);

    expect(await readAll()).toEqual(before);
  });

  it("repetirla reconoce a un taller que cambió de correo", async () => {
    await prisma.user.update({ where: { email: "rosa@taller.test" }, data: { email: "rosa.nueva@taller.test" } });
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
