import { orderListResponseSchema, type OrderListResponse, type OrderStatus } from "@sincro/schemas";
import { beforeEach, describe, expect, it } from "vitest";
import { generateTrackingToken } from "../../domain/tracking-token.ts";
import { createAppWithDatabase } from "../../testing/create-app-with-database.ts";
import { logInWorkshop, type LoggedInWorkshop } from "../../testing/log-in-workshop.ts";

interface ListedOrder {
  customerName?: string;
  status?: OrderStatus;
  dueDate?: string;
}

describe("GET /api/orders", () => {
  const { app, prisma } = createAppWithDatabase();

  let ana: LoggedInWorkshop;

  beforeEach(async () => {
    ana = await logInWorkshop({ app, prisma }, "ana");
  });

  // Directo en la base: crear decenas de pedidos por la API haría lenta cada prueba.
  async function insertOrders({ userId }: LoggedInWorkshop, orders: ListedOrder[]): Promise<void> {
    await prisma.order.createMany({
      data: orders.map(({ customerName = "Marta Quispe", status = "PENDING", dueDate = "2026-12-25" }) => ({
        userId,
        customerName,
        status,
        dueDate: new Date(dueDate),
        customerPhone: "900000002",
        garment: "Falda recta",
        measurements: { waist: 70 },
        totalCents: 9000,
        depositCents: 4000,
        trackingToken: generateTrackingToken(),
      })),
    });
  }

  // El texto se pasa sin codificar para poder probar parámetros repetidos o vacíos.
  async function list({ agent }: LoggedInWorkshop, query = ""): Promise<OrderListResponse> {
    const response = await agent.get(`/api/orders?${query}`);
    expect(response.status).toBe(200);
    expect(orderListResponseSchema.safeParse(response.body).success).toBe(true);
    return response.body;
  }

  function names({ orders }: OrderListResponse): string[] {
    return orders.map(({ customerName }) => customerName);
  }

  it("cada elemento es igual a consultar ese pedido", async () => {
    await insertOrders(ana, [{}]);

    const result = await list(ana);

    expect(result).toEqual({ orders: [expect.any(Object)], total: 1, page: 1, totalPages: 1 });
    expect(result.orders[0]).toEqual((await ana.agent.get(`/api/orders/${result.orders[0]?.id}`)).body);
  });

  it("25 pedidos con la misma fecha: tres páginas ordenadas por id, sin repetir ni omitir", async () => {
    await insertOrders(ana, Array.from({ length: 25 }, () => ({})));

    const pages = [await list(ana, "page=1"), await list(ana, "page=2"), await list(ana, "page=3")];

    expect(pages.map(({ orders }) => orders.length)).toEqual([10, 10, 5]);
    expect(pages.map(({ total, page, totalPages }) => ({ total, page, totalPages }))).toEqual([
      { total: 25, page: 1, totalPages: 3 },
      { total: 25, page: 2, totalPages: 3 },
      { total: 25, page: 3, totalPages: 3 },
    ]);
    const ids = pages.flatMap(({ orders }) => orders.map(({ id }) => id));
    expect(new Set(ids).size).toBe(25);
    expect(ids).toEqual(ids.toSorted());
  });

  it("ordena por fecha de entrega, de la más próxima a la más lejana", async () => {
    await insertOrders(ana, [{ dueDate: "2027-01-10" }, { dueDate: "2026-12-01" }, { dueDate: "2026-12-31" }]);

    expect((await list(ana)).orders.map(({ dueDate }) => dueDate)).toEqual(["2026-12-01", "2026-12-31", "2027-01-10"]);
  });

  it("una página posterior a la última llega vacía, con el total de páginas", async () => {
    await insertOrders(ana, Array.from({ length: 25 }, () => ({})));

    expect(await list(ana, "page=9")).toEqual({ orders: [], total: 25, page: 9, totalPages: 3 });
  });

  it("la página más grande que acepta el esquema no produce un error", async () => {
    await insertOrders(ana, [{}]);

    expect(await list(ana, `page=${Number.MAX_SAFE_INTEGER}`)).toMatchObject({ orders: [], total: 1 });
  });

  describe("filtros", () => {
    beforeEach(async () => {
      await insertOrders(ana, [
        { customerName: "Salud Paredes", status: "READY", dueDate: "2026-12-01" },
        { customerName: "Rosalía Díaz", status: "READY", dueDate: "2026-12-02" },
        { customerName: "SALVADOR RÍOS", status: "PENDING", dueDate: "2026-12-03" },
        { customerName: "Marta Quispe", status: "READY", dueDate: "2026-12-04" },
        { customerName: "Tela 100% lino_crudo", status: "CUTTING", dueDate: "2026-12-05" },
        { customerName: "Óscar\\Delgado", status: "DELIVERED", dueDate: "2026-12-06" },
      ]);
    });

    it.each([
      { query: "status=READY", expected: ["Salud Paredes", "Rosalía Díaz", "Marta Quispe"] },
      { query: "q=sal", expected: ["Salud Paredes", "Rosalía Díaz", "SALVADOR RÍOS"] },
      { query: "q=SaL", expected: ["Salud Paredes", "Rosalía Díaz", "SALVADOR RÍOS"] },
      { query: "status=READY&q=sal", expected: ["Salud Paredes", "Rosalía Díaz"] },
      { query: "q=+marta+", expected: ["Marta Quispe"] },
      { query: `q=${encodeURIComponent("óscar")}`, expected: ["Óscar\\Delgado"] },
      // Símbolos que PostgreSQL trata como comodines: deben buscarse tal cual.
      { query: "q=%25", expected: ["Tela 100% lino_crudo"] },
      { query: "q=_", expected: ["Tela 100% lino_crudo"] },
      { query: "q=%5C", expected: ["Óscar\\Delgado"] },
    ])("con $query solo aparecen los que corresponden", async ({ query, expected }) => {
      const result = await list(ana, query);

      expect(names(result)).toEqual(expected);
      expect(result.total).toBe(expected.length);
    });

    it("sin resultados: lista vacía y cero páginas", async () => {
      expect(await list(ana, "q=nadie")).toEqual({ orders: [], total: 0, page: 1, totalPages: 0 });
    });
  });

  it("la cantidad de páginas cuenta solo los pedidos filtrados", async () => {
    await insertOrders(ana, [
      ...Array.from({ length: 11 }, () => ({ status: "READY" }) as const),
      ...Array.from({ length: 10 }, () => ({ status: "PENDING" }) as const),
    ]);

    const result = await list(ana, "status=READY&page=2");

    expect(result).toMatchObject({ total: 11, page: 2, totalPages: 2 });
    expect(result.orders).toHaveLength(1);
  });

  it.each(["status=OTRO", "status=", "q=marta&q=nadie", "page=0", "page=-1", "page=2.5", "page=abc", "page=", "q=%00"])(
    "con %s responde como si no se hubiera enviado",
    async (query) => {
      await insertOrders(ana, Array.from({ length: 12 }, () => ({})));

      expect(await list(ana, query)).toEqual(await list(ana));
    },
  );

  it("un parámetro inválido no afecta a los demás", async () => {
    await insertOrders(ana, Array.from({ length: 12 }, () => ({})));

    const result = await list(ana, "status=OTRO&page=2");

    expect(result.orders).toHaveLength(2);
    expect(result).toEqual(await list(ana, "page=2"));
  });

  it("cada taller recibe y cuenta solo sus pedidos, también al buscar un cliente de ambos", async () => {
    const luz = await logInWorkshop({ app, prisma }, "luz");
    await insertOrders(ana, [{ customerName: "Marta de Ana" }, { customerName: "Pilar de Ana" }]);
    await insertOrders(luz, [{ customerName: "Marta de Luz" }]);

    expect(await list(ana)).toMatchObject({ total: 2 });
    expect(names(await list(ana, "q=marta"))).toEqual(["Marta de Ana"]);
    expect(await list(luz)).toMatchObject({ total: 1 });
    expect(names(await list(luz, "q=marta&status=PENDING"))).toEqual(["Marta de Luz"]);
  });
});
