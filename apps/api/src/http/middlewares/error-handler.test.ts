import { errorResponseSchema } from "@sincro/schemas";
import type { Express } from "express";
import request, { type Response } from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createAppWithoutDatabase } from "../../testing/create-app-without-database.ts";
import { openSilentPostgres } from "../../testing/open-silent-postgres.ts";

// Compara el cuerpo completo: un detalle técnico de más haría fallar la prueba.
function expectError(response: Response, statusCode: number, message: string): void {
  expect(response.status).toBe(statusCode);
  expect(response.headers["content-type"]).toMatch(/^application\/json/);
  expect(response.body).toEqual({ mensaje: message, errores: {} });
  expect(errorResponseSchema.safeParse(response.body).success).toBe(true);
}

describe("formato único de error", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("ruta inexistente: responde 404 en JSON y no con una página HTML", async () => {
    const response = await request(createAppWithoutDatabase()).get("/api/no-existe");

    expectError(response, 404, "No encontramos lo que buscas");
  });

  it("JSON mal formado: responde 400 sin errores por campo", async () => {
    const response = await request(createAppWithoutDatabase())
      .post("/api/auth/login")
      .set("Content-Type", "application/json")
      .send('{"email": ');

    expectError(response, 400, "No pudimos leer los datos enviados");
  });

  // Inicia sesión con datos válidos: es la primera consulta la que descubre el fallo.
  async function expectInternalError(app: Express): Promise<void> {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});

    const response = await request(app).post("/api/auth/login").send({ email: "ana@taller.test", password: "clave-de-ana" });

    expectError(response, 500, "Ocurrió un error inesperado. Inténtalo de nuevo");
    expect(consoleError).toHaveBeenCalledExactlyOnceWith(expect.any(Error));
  }

  it("base de datos apagada: responde 500 genérico y deja el detalle en el registro", async () => {
    await expectInternalError(createAppWithoutDatabase());
  });

  // Sin un límite de tiempo, la petición quedaría esperando para siempre.
  it.each([
    { scenario: "no contesta al conectar", completesConnection: false },
    { scenario: "deja de contestar después de conectar", completesConnection: true },
  ])("base de datos que $scenario: responde igual en vez de quedar esperando", async ({ completesConnection }) => {
    const postgres = await openSilentPostgres({ completesConnection });
    try {
      await expectInternalError(createAppWithoutDatabase(postgres.url));
    } finally {
      postgres.close();
    }
  });
});
