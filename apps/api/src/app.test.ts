import { respuestaSaludSchema } from "@sincro/schemas";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { crearAppSinBase } from "./testing/create-app-without-database.ts";

describe("GET /api/salud", () => {
  it("responde 200 con el cuerpo exacto del contrato compartido", async () => {
    const respuesta = await request(crearAppSinBase()).get("/api/salud");

    expect(respuesta.status).toBe(200);
    expect(respuesta.headers["content-type"]).toMatch(/^application\/json/);
    // El cuerpo exacto se comprueba aparte: Zod acepta propiedades adicionales.
    expect(respuesta.body).toEqual({ estado: "ok" });
    expect(respuestaSaludSchema.safeParse(respuesta.body).success).toBe(true);
  });
});
