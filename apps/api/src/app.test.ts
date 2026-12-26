import { healthResponseSchema } from "@sincro/schemas";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createAppWithoutDatabase } from "./testing/create-app-without-database.ts";

describe("GET /api/health", () => {
  it("responde 200 con el cuerpo exacto del contrato compartido", async () => {
    const response = await request(createAppWithoutDatabase()).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toMatch(/^application\/json/);
    // El cuerpo exacto se comprueba aparte: Zod acepta propiedades adicionales.
    expect(response.body).toEqual({ status: "ok" });
    expect(healthResponseSchema.safeParse(response.body).success).toBe(true);
  });
});
