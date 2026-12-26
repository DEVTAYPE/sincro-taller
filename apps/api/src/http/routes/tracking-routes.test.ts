import { errorResponseSchema, trackingResponseSchema } from "@sincro/schemas";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { generateTrackingToken } from "../../domain/tracking-token.ts";
import { createAppWithDatabase } from "../../testing/create-app-with-database.ts";
import { insertOrder } from "../../testing/insert-order.ts";
import { logInWorkshop, type LoggedInWorkshop } from "../../testing/log-in-workshop.ts";

const INVALID_LINK = { message: "Este enlace no es válido", errors: {} };

describe("GET /api/tracking/:token", () => {
  const { app, prisma } = createAppWithDatabase();

  let ana: LoggedInWorkshop;
  let order: Awaited<ReturnType<typeof insertOrder>>;

  beforeEach(async () => {
    ana = await logInWorkshop({ app, prisma }, "ana");
    order = await insertOrder(prisma, ana);
  });

  // Sin el agente del taller: el cliente no tiene cookie.
  function track(token: string) {
    return request(app).get(`/api/tracking/${token}`);
  }

  it("sin sesión, responde 200 con solo lo que puede ver el cliente y sin entregar una cookie", async () => {
    const response = await track(order.trackingToken);

    expect(response.status).toBe(200);
    // Igualdad exacta: el pedido tiene medidas, teléfono y notas, y uno de más haría fallar la prueba.
    expect(response.body).toEqual({ garment: "Vestido de novia", status: "PENDING", dueDate: "2026-12-25", balanceCents: 25000 });
    expect(trackingResponseSchema.safeParse(response.body).success).toBe(true);
    expect(response.headers["set-cookie"]).toBeUndefined();
  });

  it("muestra el estado nuevo después de que el taller lo avanza", async () => {
    await ana.agent.patch(`/api/orders/${order.id}/status`).send({ status: "CUTTING" }).expect(200);

    expect((await track(order.trackingToken)).body.status).toBe("CUTTING");
  });

  it.each([
    { scenario: "un token que no existe", token: () => generateTrackingToken() },
    { scenario: "un texto cualquiera", token: () => "mi-pedido" },
    // PostgreSQL lo rechaza: sin comprobar el formato antes, sería un error 500.
    { scenario: "un texto con el carácter nulo", token: () => "%00" },
    { scenario: "el id de un pedido", token: () => order.id },
  ])("con $scenario, responde 404", async ({ token }) => {
    const response = await track(token());

    expect(response.status).toBe(404);
    expect(response.body).toEqual(INVALID_LINK);
    expect(errorResponseSchema.safeParse(response.body).success).toBe(true);
  });

  it("deja de funcionar cuando el taller elimina el pedido", async () => {
    await track(order.trackingToken).expect(200);
    await ana.agent.delete(`/api/orders/${order.id}`).expect(204);

    const response = await track(order.trackingToken);

    expect(response.status).toBe(404);
    expect(response.body).toEqual(INVALID_LINK);
  });

  it("es de solo lectura: cualquier otro método responde 404 y no cambia el pedido", async () => {
    // Con un token que sí funciona; si no, el 404 no demostraría nada.
    await track(order.trackingToken).expect(200);

    for (const method of ["post", "put", "patch", "delete"] as const) {
      const response = await request(app)[method](`/api/tracking/${order.trackingToken}`).send({ status: "CUTTING" });

      expect(response.status, method).toBe(404);
    }
    expect(await prisma.order.findMany()).toEqual([order]);
  });
});
