import { randomUUID } from "node:crypto";
import { errorResponseSchema, ORDER_STATUSES, orderResponseSchema, statusChangeSchema, type OrderStatus } from "@sincro/schemas";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createAppWithDatabase } from "../../testing/create-app-with-database.ts";
import { insertOrder } from "../../testing/insert-order.ts";
import { logInWorkshop, type LoggedInWorkshop } from "../../testing/log-in-workshop.ts";
import { schemaMessages } from "../../testing/schema-messages.ts";

const NOT_ALLOWED = { message: "El pedido no puede pasar a ese estado", errors: {} };

describe("PATCH /api/orders/:id/status", () => {
  const { app, prisma } = createAppWithDatabase();

  let ana: LoggedInWorkshop;

  beforeEach(async () => {
    ana = await logInWorkshop({ app, prisma }, "ana");
  });

  function changeStatus({ agent }: LoggedInWorkshop, id: string, body: object) {
    return agent.patch(`/api/orders/${id}/status`).send(body);
  }

  // Todas las columnas, también updatedAt: detecta incluso una escritura que deja los mismos datos.
  function readAll() {
    return prisma.order.findMany({ orderBy: { id: "asc" } });
  }

  it("recorre el ciclo completo sin cambiar los demás datos ni los demás pedidos", async () => {
    const row = await insertOrder(prisma, ana);
    const untouched = await insertOrder(prisma, ana);
    const { body: order } = await ana.agent.get(`/api/orders/${row.id}`);

    for (const status of ["CUTTING", "FITTING", "READY", "DELIVERED"]) {
      const response = await changeStatus(ana, row.id, { status });

      expect(response.status, status).toBe(200);
      expect(response.body).toEqual({ ...order, status });
      expect(orderResponseSchema.safeParse(response.body).success).toBe(true);
      expect(await prisma.order.findUnique({ where: { id: row.id } })).toEqual({ ...row, status, updatedAt: expect.any(Date) });
    }
    expect(await prisma.order.findUnique({ where: { id: untouched.id } })).toEqual(untouched);
  });

  it.each<{ scenario: string; from: OrderStatus; to: OrderStatus }>([
    { scenario: "saltar un estado", from: "CUTTING", to: "READY" },
    { scenario: "retroceder", from: "CUTTING", to: "PENDING" },
    { scenario: "repetir el actual", from: "CUTTING", to: "CUTTING" },
    ...ORDER_STATUSES.map((to) => ({ scenario: "mover un pedido entregado", from: "DELIVERED" as const, to })),
  ])("$scenario, de $from a $to: responde 409 y no cambia nada", async ({ from, to }) => {
    const { id } = await insertOrder(prisma, { ...ana, status: from });
    const before = await readAll();

    const response = await changeStatus(ana, id, { status: to });

    expect(response.status).toBe(409);
    expect(response.body).toEqual(NOT_ALLOWED);
    expect(errorResponseSchema.safeParse(response.body).success).toBe(true);
    expect(await readAll()).toEqual(before);
  });

  it.each([
    { scenario: "desconocido", body: { status: "LISTO" } },
    { scenario: "ausente", body: {} },
  ])("estado $scenario: responde 400 con el mensaje del esquema y no cambia nada", async ({ body }) => {
    const { id } = await insertOrder(prisma, ana);
    const before = await readAll();

    const response = await changeStatus(ana, id, body);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ message: "Revisa los datos ingresados", errors: { status: "Elige un estado válido" } });
    expect(response.body.errors).toEqual(schemaMessages(statusChangeSchema, body));
    expect(await readAll()).toEqual(before);
  });

  it("sin sesión: responde 401 y no cambia nada", async () => {
    const { id } = await insertOrder(prisma, ana);
    const before = await readAll();

    // Con datos válidos e inválidos: la sesión se comprueba antes que los datos y que el id.
    for (const [orderId, body] of [[id, { status: "CUTTING" }], ["abc", {}]] as const) {
      const response = await request(app).patch(`/api/orders/${orderId}/status`).send(body);

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ message: "Debes iniciar sesión", errors: {} });
    }
    expect(await readAll()).toEqual(before);
  });

  // También con un destino que no corresponde: un 409 revelaría que el pedido existe.
  it.each(["CUTTING", "READY", "PENDING"])(
    "a %s, responde el mismo 404 si el pedido es de otro taller, no existe o su id es inválido",
    async (status) => {
      const luz = await logInWorkshop({ app, prisma }, "luz");
      const { id } = await insertOrder(prisma, luz);
      const before = await readAll();

      for (const orderId of [id, randomUUID(), "abc"]) {
        const response = await changeStatus(ana, orderId, { status });

        expect(response.status, orderId).toBe(404);
        expect(response.body, orderId).toEqual({ message: "No encontramos el pedido", errors: {} });
      }
      expect(await readAll()).toEqual(before);
    },
  );

  // Con la fila bloqueada, las dos peticiones llegan a la base antes de que alguna termine.
  // Sin el bloqueo podrían ejecutarse una tras otra, y la prueba pasaría aunque hubiera un error.
  it("de dos cambios simultáneos, solo uno avanza el pedido", async () => {
    const { id } = await insertOrder(prisma, ana);

    const pending = await prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw`SELECT "id" FROM "Order" WHERE "id" = ${id}::uuid FOR UPDATE`;
      // supertest no envía la petición hasta que se llama a "then".
      const requests = [1, 2].map(() => changeStatus(ana, id, { status: "CUTTING" }).then((response) => response));
      // Fuera de la transacción: dentro, PostgreSQL repetiría siempre la primera lectura.
      await vi.waitFor(
        async () => {
          const waiting = await prisma.$queryRaw<unknown[]>`
            SELECT "pid" FROM "pg_stat_activity" WHERE "datname" = current_database() AND "wait_event_type" = 'Lock'`;
          expect(waiting, "peticiones detenidas por el bloqueo").toHaveLength(2);
        },
        { timeout: 3_000 },
      );
      // Sin esperarlas aquí: no terminan hasta que la transacción acabe y suelte la fila.
      return requests;
    });
    const responses = await Promise.all(pending);

    expect(responses.map(({ status }) => status).sort()).toEqual([200, 409]);
    expect(responses.find(({ status }) => status === 409)?.body).toEqual(NOT_ALLOWED);
    expect((await prisma.order.findUniqueOrThrow({ where: { id } })).status).toBe("CUTTING");
  });
});
