import { describe, expect, it } from "vitest";
import type { Schema } from "./index.ts";
import {
  ORDER_STATUSES,
  orderListResponseSchema,
  orderQuerySchema,
  orderResponseSchema,
  orderSchema,
  statusChangeSchema,
  trackingResponseSchema,
} from "./order.ts";

const VALID_ORDER = {
  customerName: "Lucía Fernández",
  customerPhone: "900000004",
  garment: "Vestido de novia",
  measurements: { bust: 88, waist: 68.5 },
  dueDate: "2026-12-25",
  total: "1800.00",
  deposit: "900",
  notes: "Traerá los zapatos a la primera prueba.",
};

const NULL_CHARACTER = "\0";

// Lista y no objeto: así falla también si un campo da dos mensajes a la vez.
function errorsOf(schema: Schema<unknown>, data: unknown): string[] {
  const issues = schema.safeParse(data).error?.issues ?? [];
  return issues.map(({ path, message }) => `${path.join(".")}: ${message}`);
}

function orderErrors(changes: Record<string, unknown>): string[] {
  return errorsOf(orderSchema, { ...VALID_ORDER, ...changes });
}

describe("orderSchema", () => {
  it("acepta un pedido completo sin cambiarlo", () => {
    expect(orderSchema.parse(VALID_ORDER)).toEqual(VALID_ORDER);
  });

  it("sin ningún campo: un solo mensaje en cada uno obligatorio", () => {
    expect(errorsOf(orderSchema, {})).toEqual([
      "customerName: Ingresa el nombre del cliente",
      "customerPhone: Ingresa el teléfono del cliente",
      "garment: Ingresa la prenda",
      "measurements: Revisa las medidas",
      "dueDate: Ingresa la fecha de entrega",
      "total: Ingresa el total",
      "deposit: Ingresa el adelanto. Si no hubo, escribe 0",
    ]);
  });

  it.each([
    { scenario: "vacíos", value: "" },
    { scenario: "solo con espacios", value: "   " },
    { scenario: "solo con el carácter nulo", value: NULL_CHARACTER },
  ])("textos $scenario: los mismos mensajes que si faltaran", ({ value }) => {
    expect(orderErrors({ customerName: value, customerPhone: value, garment: value })).toEqual([
      "customerName: Ingresa el nombre del cliente",
      "customerPhone: Ingresa el teléfono del cliente",
      "garment: Ingresa la prenda",
    ]);
  });

  it("fecha e importes vacíos: los mismos mensajes que si faltaran", () => {
    expect(orderErrors({ dueDate: "", total: "", deposit: " " })).toEqual([
      "dueDate: Ingresa la fecha de entrega",
      "total: Ingresa el total",
      "deposit: Ingresa el adelanto. Si no hubo, escribe 0",
    ]);
  });

  it("quita los espacios de los extremos y el carácter nulo", () => {
    const order = orderSchema.parse({
      ...VALID_ORDER,
      customerName: `  Lucía ${NULL_CHARACTER}Fernández `,
      customerPhone: " 900000004 ",
      garment: " Vestido de novia ",
      total: " 1800.00 ",
      deposit: " 900 ",
      notes: ` Traerá los zapatos a la primera prueba.${NULL_CHARACTER} `,
    });

    expect(order).toEqual(VALID_ORDER);
  });

  it("descarta los campos que no se pueden elegir", () => {
    const order = orderSchema.parse({ ...VALID_ORDER, status: "READY", userId: "otro", trackingToken: "elegido" });

    expect(order).toEqual(VALID_ORDER);
  });

  it("limita la longitud de los textos", () => {
    const longest = { customerName: "a".repeat(100), garment: "a".repeat(100), notes: "a".repeat(1000) };

    expect(orderErrors(longest)).toEqual([]);
    expect(orderErrors({ customerName: `${longest.customerName}a`, garment: `${longest.garment}a`, notes: `${longest.notes}a` })).toEqual([
      "customerName: El nombre no puede superar los 100 caracteres",
      "garment: La prenda no puede superar los 100 caracteres",
      "notes: Las notas no pueden superar los 1000 caracteres",
    ]);
  });

  describe("teléfono", () => {
    it.each(["900000004", "01 234 5678", "+51 900-000-004", "123456", "123456789012345"])("acepta %s", (customerPhone) => {
      expect(orderErrors({ customerPhone })).toEqual([]);
    });

    it.each(["12345", "1234567890123456", "(01) 234-5678", "900.000.004", "01 - 2345678", "novecientos", "900 000 00x", "51+900000004", "900--000004", "-900000004"])(
      "rechaza %s",
      (customerPhone) => {
        expect(orderErrors({ customerPhone })).toEqual(["customerPhone: Ingresa un teléfono de 6 a 15 dígitos, separados solo por un espacio o un guion"]);
      },
    );
  });

  describe("medidas", () => {
    it("acepta todas las claves del glosario, con los límites incluidos", () => {
      const measurements = { bust: 1, waist: 300, hips: 90.5, length: 100, neck: 40, chest: 100, shoulder: 45, sleeve: 60, rise: 27 };

      expect(orderSchema.parse({ ...VALID_ORDER, measurements }).measurements).toEqual(measurements);
    });

    it("acepta un pedido todavía sin medidas", () => {
      expect(orderErrors({ measurements: {} })).toEqual([]);
    });

    it.each([0, 0.9, 300.1, -5])("rechaza %s en la medida que corresponde", (bust) => {
      expect(orderErrors({ measurements: { bust, waist: 68 } })).toEqual(["measurements.bust: Ingresa una medida entre 1 y 300 cm"]);
    });

    // NaN es lo que envía el formulario al escribir «68,5» o «abc».
    it.each(["88", null, Number.NaN])("rechaza %s, que no es un número", (bust) => {
      expect(orderErrors({ measurements: { bust, waist: 68 } })).toEqual(["measurements.bust: Ingresa la medida en números y sin comas, como 68.5"]);
    });

    it.each([
      { scenario: "una medida desconocida", measurements: { bust: 88, cuello: 40 } },
      { scenario: "una lista", measurements: [88, 68] },
      { scenario: "un texto", measurements: "88" },
    ])("con $scenario: avisa en vez de descartarla", ({ measurements }) => {
      expect(orderErrors({ measurements })).toEqual(["measurements: Revisa las medidas"]);
    });
  });

  describe("fecha de entrega", () => {
    // Las pasadas se aceptan: hay que poder corregir un pedido ya entregado.
    it.each(["2000-01-01", "2028-02-29", "2099-12-31"])("acepta %s sin cambiarla", (dueDate) => {
      expect(orderSchema.parse({ ...VALID_ORDER, dueDate }).dueDate).toBe(dueDate);
    });

    it.each(["2026-02-29", "2026-13-01", "25/12/2026", "2026-12-25T10:00:00Z", "2026-12-25 "])("rechaza %s", (dueDate) => {
      expect(orderErrors({ dueDate })).toEqual(["dueDate: Ingresa una fecha que exista, con día, mes y año"]);
    });

    // Las dos primeras son lo que entrega un campo de fecha al escribir el año «26» o «20266».
    it.each(["0026-12-25", "20266-12-25", "1999-12-31", "2100-01-01"])("rechaza %s por su año", (dueDate) => {
      expect(orderErrors({ dueDate })).toEqual(["dueDate: El año debe estar entre 2000 y 2099"]);
    });
  });

  describe("importes", () => {
    it.each(["12.345", "1,200.50", "1200,50", "-5", "1e3", ".5", "5.", "S/ 5", "cinco", 350.5, null])(
      "rechaza %s: solo texto en soles, con máximo 2 decimales",
      (amount) => {
        expect(orderErrors({ total: amount, deposit: amount })).toEqual([
          "total: Ingresa el total sin comas y con máximo 2 decimales, como 1200.50",
          "deposit: Ingresa el adelanto sin comas y con máximo 2 decimales, como 100.50",
        ]);
      },
    );

    it.each(["0", "0.00"])("el total %s debe ser mayor que cero", (total) => {
      expect(orderErrors({ total, deposit: "0" })).toEqual(["total: El total debe ser mayor que cero"]);
    });

    it("el total tiene un máximo", () => {
      expect(orderErrors({ total: "999999.99" })).toEqual([]);
      expect(orderErrors({ total: "1000000" })).toEqual(["total: El total no puede superar S/ 999999.99"]);
    });

    it.each([
      { scenario: "cero", deposit: "0" },
      { scenario: "igual al total", deposit: "1800" },
    ])("acepta un adelanto $scenario", ({ deposit }) => {
      expect(orderErrors({ deposit })).toEqual([]);
    });

    it.each([
      { total: "100", deposit: "100.01" },
      // Como texto, "9" es mayor que "10": deben compararse como importes.
      { total: "9", deposit: "10" },
    ])("rechaza un adelanto de $deposit para un total de $total", (amounts) => {
      expect(orderErrors(amounts)).toEqual(["deposit: El adelanto no puede superar el total"]);
    });

    // Uno por campo y por tipo de fallo: Zod omite esta regla con facilidad si falla otra.
    it.each([
      { field: "customerName", value: undefined, message: "Ingresa el nombre del cliente" },
      { field: "customerName", value: "", message: "Ingresa el nombre del cliente" },
      { field: "customerPhone", value: "", message: "Ingresa el teléfono del cliente" },
      { field: "customerPhone", value: "123", message: "Ingresa un teléfono de 6 a 15 dígitos, separados solo por un espacio o un guion" },
      { field: "garment", value: "", message: "Ingresa la prenda" },
      { field: "garment", value: "a".repeat(101), message: "La prenda no puede superar los 100 caracteres" },
      { field: "measurements", value: { cuello: 40 }, message: "Revisa las medidas" },
      { field: "dueDate", value: "", message: "Ingresa la fecha de entrega" },
      { field: "dueDate", value: "25/12/2026", message: "Ingresa una fecha que exista, con día, mes y año" },
      { field: "dueDate", value: "0026-12-25", message: "El año debe estar entre 2000 y 2099" },
      { field: "notes", value: 5, message: "Revisa las notas" },
    ])("avisa del adelanto mayor aunque $field sea inválido ($message)", ({ field, value, message }) => {
      expect(orderErrors({ [field]: value, total: "100", deposit: "200" })).toEqual([
        `${field}: ${message}`,
        "deposit: El adelanto no puede superar el total",
      ]);
    });

    it("con un importe inválido no los compara", () => {
      expect(orderErrors({ total: "0", deposit: "200" })).toEqual(["total: El total debe ser mayor que cero"]);
    });
  });

  describe("notas", () => {
    it.each([
      { scenario: "ausentes", notes: undefined },
      { scenario: "nulas", notes: null },
      { scenario: "vacías", notes: "" },
      { scenario: "solo con espacios", notes: "   " },
    ])("$scenario: quedan en null", ({ notes }) => {
      expect(orderSchema.parse({ ...VALID_ORDER, notes }).notes).toBeNull();
    });

    it("rechaza lo que no es texto", () => {
      expect(orderErrors({ notes: 5 })).toEqual(["notes: Revisa las notas"]);
    });
  });
});

describe("statusChangeSchema", () => {
  // Los de la especificación, escritos aquí: así falla si cambian de nombre o de orden.
  it("los estados siguen el orden del ciclo", () => {
    expect(ORDER_STATUSES).toEqual(["PENDING", "CUTTING", "FITTING", "READY", "DELIVERED"]);
  });

  it.each(ORDER_STATUSES)("acepta %s", (status) => {
    expect(statusChangeSchema.parse({ status })).toEqual({ status });
  });

  it.each([undefined, null, "", "LISTO", "ready"])("rechaza %s", (status) => {
    expect(errorsOf(statusChangeSchema, { status })).toEqual(["status: Elige un estado válido"]);
  });
});

describe("orderQuerySchema", () => {
  const DEFAULTS = { status: undefined, q: "", page: 1 };

  it("sin parámetros: usa los predeterminados", () => {
    expect(orderQuerySchema.parse({})).toEqual(DEFAULTS);
  });

  it("convierte la página en número y quita los espacios de la búsqueda", () => {
    expect(orderQuerySchema.parse({ status: "READY", q: " sal ", page: "3" })).toEqual({ status: "READY", q: "sal", page: 3 });
  });

  it.each([
    { status: "OTRO" },
    { status: "" },
    { status: ["READY", "READY"] },
    { q: ["ana", "luz"] },
    { q: NULL_CHARACTER },
    { page: "0" },
    { page: "-1" },
    { page: "2.5" },
    { page: "abc" },
    { page: "" },
    { page: ["2", "3"] },
    { page: "99999999999999999999" },
  ])("con %j: vuelve al predeterminado", (query) => {
    expect(orderQuerySchema.parse(query)).toEqual(DEFAULTS);
  });

  it("un parámetro inválido no afecta a los demás", () => {
    expect(orderQuerySchema.parse({ status: "OTRO", q: "ana", page: "2" })).toEqual({ status: undefined, q: "ana", page: 2 });
    expect(orderQuerySchema.parse({ status: "READY", q: "ana", page: "x" })).toEqual({ status: "READY", q: "ana", page: 1 });
  });
});

describe("respuestas", () => {
  const ORDER_RESPONSE = {
    id: "00000000-0000-4000-9000-000000000001",
    customerName: "Lucía Fernández",
    customerPhone: "900000004",
    garment: "Vestido de novia",
    measurements: { bust: 88 },
    dueDate: "2026-12-25",
    totalCents: 180000,
    depositCents: 90000,
    balanceCents: 90000,
    status: "PENDING",
    trackingToken: "token-de-prueba",
    notes: null,
  };

  it("un pedido y un listado cumplen su contrato", () => {
    const list = { orders: [ORDER_RESPONSE], total: 1, page: 1, totalPages: 1 };

    expect(orderResponseSchema.parse(ORDER_RESPONSE)).toEqual(ORDER_RESPONSE);
    expect(orderListResponseSchema.parse(list)).toEqual(list);
  });

  it("un importe con decimales no cumple el contrato", () => {
    expect(orderResponseSchema.safeParse({ ...ORDER_RESPONSE, totalCents: 1800.5 }).success).toBe(false);
  });

  it("el seguimiento solo tiene prenda, estado, fecha y saldo", () => {
    expect(trackingResponseSchema.parse(ORDER_RESPONSE)).toEqual({
      garment: "Vestido de novia",
      status: "PENDING",
      dueDate: "2026-12-25",
      balanceCents: 90000,
    });
  });
});
