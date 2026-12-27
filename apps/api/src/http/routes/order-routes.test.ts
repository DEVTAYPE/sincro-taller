import { randomUUID } from "node:crypto";
import { errorResponseSchema, orderResponseSchema, orderSchema, type OrderResponse } from "@sincro/schemas";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createAppWithDatabase } from "../../testing/create-app-with-database.ts";
import { logInWorkshop, type LoggedInWorkshop } from "../../testing/log-in-workshop.ts";
import { schemaMessages } from "../../testing/schema-messages.ts";

const VALID_ORDER = {
  customerName: "Lucía Fernández",
  customerPhone: "900000004",
  garment: "Vestido de novia",
  measurements: { bust: 88, waist: 68.5 },
  dueDate: "2026-12-25",
  total: "350",
  deposit: "100",
  notes: "Traerá los zapatos a la primera prueba.",
};

const OTHER_DATA = {
  customerName: "Jorge Huamán",
  customerPhone: "+51 900-000-006",
  garment: "Pantalón de vestir",
  measurements: { waist: 88, rise: 27 },
  dueDate: "2027-01-15",
  total: "130.50",
  deposit: "130.50",
  notes: "Dobladillo ancho.",
};

const NOT_FOUND = { message: "No encontramos el pedido", errors: {} };

describe("pedidos de un taller", () => {
  const { app, prisma } = createAppWithDatabase();

  let ana: LoggedInWorkshop;

  beforeEach(async () => {
    ana = await logInWorkshop({ app, prisma }, "ana");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  async function createOrder({ agent }: LoggedInWorkshop, changes: Partial<typeof VALID_ORDER> = {}): Promise<OrderResponse> {
    const response = await agent.post("/api/orders").send({ ...VALID_ORDER, ...changes });
    expect(response.status).toBe(201);
    return response.body;
  }

  // Todas las columnas: detecta cualquier cambio, no solo filas de más o de menos.
  function readAll() {
    return prisma.order.findMany({ orderBy: { id: "asc" } });
  }

  describe.each(["post", "put"] as const)("datos inválidos con %s", (method) => {
    it.each([
      {
        scenario: "campos ausentes",
        data: {},
        errors: {
          customerName: "Ingresa el nombre del cliente",
          customerPhone: "Ingresa el teléfono del cliente",
          garment: "Ingresa la prenda",
          measurements: "Revisa las medidas",
          dueDate: "Ingresa la fecha de entrega",
          total: "Ingresa el total",
          deposit: "Ingresa el adelanto. Si no hubo, escribe 0",
        },
      },
      {
        scenario: "varios campos inválidos",
        data: { ...VALID_ORDER, customerName: "   ", customerPhone: "123", dueDate: "2026-02-29", total: "12.345" },
        errors: {
          customerName: "Ingresa el nombre del cliente",
          customerPhone: "Ingresa un teléfono de 6 a 15 dígitos, separados solo por un espacio o un guion",
          dueDate: "Ingresa una fecha que exista, con día, mes y año",
          total: "Ingresa el total sin comas y con máximo 2 decimales, como 1200.50",
        },
      },
      {
        scenario: "adelanto mayor que el total",
        data: { ...VALID_ORDER, total: "100", deposit: "100.01" },
        errors: { deposit: "El adelanto no puede superar el total" },
      },
      {
        scenario: "adelanto mayor que el total y nombre ausente",
        data: { ...VALID_ORDER, customerName: undefined, total: "100", deposit: "100.01" },
        errors: { customerName: "Ingresa el nombre del cliente", deposit: "El adelanto no puede superar el total" },
      },
      {
        scenario: "medida fuera de rango",
        data: { ...VALID_ORDER, measurements: { bust: 301, waist: 68 } },
        errors: { "measurements.bust": "Ingresa una medida entre 1 y 300 cm" },
      },
    ])("$scenario: responde 400 con el mensaje del esquema y no guarda nada", async ({ data, errors }) => {
      const { id } = await createOrder(ana);
      const before = await readAll();

      const response = await ana.agent[method](method === "post" ? "/api/orders" : `/api/orders/${id}`).send(data);

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Revisa los datos ingresados", errors });
      expect(response.body.errors).toEqual(schemaMessages(orderSchema, data));
      expect(errorResponseSchema.safeParse(response.body).success).toBe(true);
      expect(await readAll()).toEqual(before);
    });
  });

  describe("crear", () => {
    it("responde 201 con el pedido completo, en PENDING y con el saldo calculado", async () => {
      const response = await ana.agent.post("/api/orders").send(VALID_ORDER);

      expect(response.status).toBe(201);
      // Igualdad exacta: un dato de más, como el id del taller, haría fallar la prueba.
      expect(response.body).toEqual({
        id: expect.any(String),
        customerName: "Lucía Fernández",
        customerPhone: "900000004",
        garment: "Vestido de novia",
        measurements: { bust: 88, waist: 68.5 },
        dueDate: "2026-12-25",
        totalCents: 35000,
        depositCents: 10000,
        balanceCents: 25000,
        status: "PENDING",
        trackingToken: expect.stringMatching(/^[\w-]{43}$/),
        notes: "Traerá los zapatos a la primera prueba.",
      });
      expect(orderResponseSchema.safeParse(response.body).success).toBe(true);
    });

    it.each([
      { total: "19.99", cents: 1999 },
      { total: "350.5", cents: 35050 },
      { total: "350", cents: 35000 },
      { total: "999999.99", cents: 99_999_999 },
    ])("guarda un total de $total soles como $cents céntimos", async ({ total, cents }) => {
      const { id } = await createOrder(ana, { total, deposit: total });

      expect(await prisma.order.findUniqueOrThrow({ where: { id } })).toMatchObject({ totalCents: cents, depositCents: cents });
    });

    it("sin medidas, adelanto ni notas: los devuelve vacíos", async () => {
      const response = await ana.agent.post("/api/orders").send({ ...VALID_ORDER, measurements: {}, deposit: "0", notes: undefined });

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({ measurements: {}, depositCents: 0, balanceCents: 35000, notes: null });
    });

    it("guarda el nombre sin los espacios de los extremos", async () => {
      expect((await createOrder(ana, { customerName: "  Lucía Fernández " })).customerName).toBe("Lucía Fernández");
    });

    it("ignora el estado, el taller y el token que lleguen en el cuerpo", async () => {
      const luz = await logInWorkshop({ app, prisma }, "luz");

      const response = await ana.agent
        .post("/api/orders")
        .send({ ...VALID_ORDER, status: "READY", userId: luz.userId, trackingToken: "elegido-por-el-cliente" });

      expect(response.status).toBe(201);
      const [order] = await readAll();
      expect(order).toMatchObject({ status: "PENDING", userId: ana.userId });
      expect(order?.trackingToken).not.toBe("elegido-por-el-cliente");
    });

    it("cada pedido recibe un token distinto", async () => {
      expect((await createOrder(ana)).trackingToken).not.toBe((await createOrder(ana)).trackingToken);
    });
  });

  // El servidor puede estar en otra zona horaria: la fecha no debe moverse de día.
  it.each([
    { zone: "America/Lima", offset: 300 },
    { zone: "Pacific/Kiritimati", offset: -840 },
  ])("la fecha de entrega es la misma en $zone", async ({ zone, offset }) => {
    vi.stubEnv("TZ", zone);
    // Comprueba que el cambio de zona surtió efecto; si no, la prueba no demostraría nada.
    expect(new Date("2026-12-25T00:00:00Z").getTimezoneOffset()).toBe(offset);

    const { id, dueDate } = await createOrder(ana, { dueDate: "2026-12-25" });

    expect(dueDate).toBe("2026-12-25");
    expect((await ana.agent.get(`/api/orders/${id}`)).body.dueDate).toBe("2026-12-25");
    expect(await prisma.$queryRaw`SELECT "dueDate"::text FROM "Order"`).toEqual([{ dueDate: "2026-12-25" }]);
  });

  it("consultar un pedido devuelve lo mismo que al crearlo", async () => {
    const order = await createOrder(ana);

    const response = await ana.agent.get(`/api/orders/${order.id}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual(order);
  });

  describe("editar", () => {
    it("reemplaza los datos sin cambiar el estado ni el token", async () => {
      const { id, trackingToken } = await createOrder(ana);
      await prisma.order.update({ where: { id }, data: { status: "CUTTING" } });

      const response = await ana.agent.put(`/api/orders/${id}`).send({ ...OTHER_DATA, status: "READY", trackingToken: "otro" });

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        id,
        customerName: "Jorge Huamán",
        customerPhone: "+51 900-000-006",
        garment: "Pantalón de vestir",
        measurements: { waist: 88, rise: 27 },
        dueDate: "2027-01-15",
        totalCents: 13050,
        depositCents: 13050,
        balanceCents: 0,
        status: "CUTTING",
        trackingToken,
        notes: "Dobladillo ancho.",
      });
      expect((await ana.agent.get(`/api/orders/${id}`)).body).toEqual(response.body);
    });

    it.each([
      { scenario: "vacías", notes: "" },
      { scenario: "ausentes", notes: undefined },
    ])("con notas $scenario: las elimina", async ({ notes }) => {
      const { id } = await createOrder(ana);

      const response = await ana.agent.put(`/api/orders/${id}`).send({ ...VALID_ORDER, notes });

      expect(response.status).toBe(200);
      expect(response.body.notes).toBeNull();
    });

    it("no toca los demás pedidos del taller", async () => {
      const edited = await createOrder(ana);
      const untouched = await createOrder(ana);

      await ana.agent.put(`/api/orders/${edited.id}`).send(OTHER_DATA).expect(200);

      expect((await ana.agent.get(`/api/orders/${untouched.id}`)).body).toEqual(untouched);
    });
  });

  it("eliminar responde 204 en cualquier estado, y después el pedido ya no existe", async () => {
    const { id } = await createOrder(ana);
    const untouched = await createOrder(ana);
    await prisma.order.update({ where: { id }, data: { status: "DELIVERED" } });

    const response = await ana.agent.delete(`/api/orders/${id}`);

    expect(response.status).toBe(204);
    expect(response.body).toEqual({});
    expect((await readAll()).map((order) => order.id)).toEqual([untouched.id]);
    for (const next of [await ana.agent.get(`/api/orders/${id}`), await ana.agent.delete(`/api/orders/${id}`)]) {
      expect(next.status).toBe(404);
      expect(next.body).toEqual(NOT_FOUND);
    }
  });

  describe("acceso", () => {
    it.each([
      { method: "get", path: "" },
      { method: "post", path: "" },
      { method: "get", path: "/:id" },
      { method: "put", path: "/:id" },
      { method: "delete", path: "/:id" },
    ] as const)("sin sesión, $method /api/orders$path responde 401 y no cambia nada", async ({ method, path }) => {
      const { id } = await createOrder(ana);
      const before = await readAll();

      // Con datos válidos e inválidos: la sesión se comprueba antes que los datos y que el id.
      for (const [data, orderId] of [[OTHER_DATA, id], [{}, "abc"]] as const) {
        const response = await request(app)[method](`/api/orders${path.replace(":id", orderId)}`).send(data);

        expect(response.status).toBe(401);
        expect(response.body).toEqual({ message: "Debes iniciar sesión", errors: {} });
      }
      expect(await readAll()).toEqual(before);
    });

    it.each(["get", "put", "delete"] as const)(
      "%s responde el mismo 404 si el pedido es de otro taller, no existe o su id es inválido",
      async (method) => {
        const luz = await logInWorkshop({ app, prisma }, "luz");
        const { id } = await createOrder(luz);
        const before = await readAll();

        for (const orderId of [id, randomUUID(), "abc"]) {
          const response = await ana.agent[method](`/api/orders/${orderId}`).send(OTHER_DATA);

          expect(response.status, orderId).toBe(404);
          expect(response.body, orderId).toEqual(NOT_FOUND);
        }
        expect(await readAll()).toEqual(before);
        // El mismo pedido sí existe para su taller.
        expect((await luz.agent.get(`/api/orders/${id}`)).status).toBe(200);
      },
    );
  });
});
