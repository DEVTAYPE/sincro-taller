import { afterEach, describe, expect, it, vi } from "vitest";
import { createAppWithDatabase } from "../../testing/create-app-with-database.ts";
import { insertOrder } from "../../testing/insert-order.ts";
import { logInWorkshop } from "../../testing/log-in-workshop.ts";

const HEADER = "X-Simulate-Failure";

describe("fallo simulado del cambio de estado", () => {
  const { app, prisma } = createAppWithDatabase({ allowSimulatedFailure: true });
  // Sin la opción: es la configuración por defecto.
  const { app: defaultApp } = createAppWithDatabase();

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("responde 500 como un error real, sin tocar el pedido, y el reintento sin el encabezado avanza", async () => {
    const ana = await logInWorkshop({ app, prisma }, "ana");
    const row = await insertOrder(prisma, ana);
    const url = `/api/orders/${row.id}/status`;
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});

    const failure = await ana.agent.patch(url).set(HEADER, "1").send({ status: "CUTTING" });

    expect(failure.status).toBe(500);
    expect(failure.body).toEqual({ message: "Ocurrió un error inesperado. Inténtalo de nuevo", errors: {} });
    expect(consoleError).toHaveBeenCalledExactlyOnceWith(expect.any(Error));
    // La fila completa: updatedAt delataría una escritura.
    expect(await prisma.order.findUnique({ where: { id: row.id } })).toEqual(row);

    const retry = await ana.agent.patch(url).send({ status: "CUTTING" });

    expect(retry.status).toBe(200);
    expect(retry.body.status).toBe("CUTTING");
  });

  it("no afecta a una edición", async () => {
    const ana = await logInWorkshop({ app, prisma }, "ana");
    const { id } = await insertOrder(prisma, ana);

    const response = await ana.agent.put(`/api/orders/${id}`).set(HEADER, "1").send({
      customerName: "Jorge Huamán",
      customerPhone: "900000006",
      garment: "Pantalón de vestir",
      measurements: {},
      dueDate: "2027-01-15",
      total: "130.50",
      deposit: "0",
    });

    expect(response.status).toBe(200);
    expect(response.body.customerName).toBe("Jorge Huamán");
  });

  it.each([
    { scenario: "con el valor 0", testedApp: app, value: "0" },
    { scenario: "sin permiso", testedApp: defaultApp, value: "1" },
  ])("$scenario, el encabezado se ignora y el pedido avanza", async ({ testedApp, value }) => {
    const ana = await logInWorkshop({ app: testedApp, prisma }, "ana");
    const { id } = await insertOrder(prisma, ana);

    const response = await ana.agent.patch(`/api/orders/${id}/status`).set(HEADER, value).send({ status: "CUTTING" });

    expect(response.status).toBe(200);
    expect(response.body.status).toBe("CUTTING");
  });
});
