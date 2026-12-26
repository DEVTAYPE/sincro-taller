import { respuestaErrorSchema } from "@sincro/schemas";
import type { Express } from "express";
import request, { type Response } from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { crearAppSinBase } from "../../testing/create-app-without-database.ts";
import { abrirPostgresMudo } from "../../testing/open-silent-postgres.ts";

// Compara el cuerpo completo: un detalle técnico de más haría fallar la prueba.
function esperarError(respuesta: Response, codigo: number, mensaje: string): void {
  expect(respuesta.status).toBe(codigo);
  expect(respuesta.headers["content-type"]).toMatch(/^application\/json/);
  expect(respuesta.body).toEqual({ mensaje, errores: {} });
  expect(respuestaErrorSchema.safeParse(respuesta.body).success).toBe(true);
}

describe("formato único de error", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("ruta inexistente: responde 404 en JSON y no con una página HTML", async () => {
    const respuesta = await request(crearAppSinBase()).get("/api/no-existe");

    esperarError(respuesta, 404, "No encontramos lo que buscas");
  });

  it("JSON mal formado: responde 400 sin errores por campo", async () => {
    const respuesta = await request(crearAppSinBase())
      .post("/api/auth/login")
      .set("Content-Type", "application/json")
      .send('{"email": ');

    esperarError(respuesta, 400, "No pudimos leer los datos enviados");
  });

  // Inicia sesión con datos válidos: es la primera consulta la que descubre el fallo.
  async function esperarErrorInterno(app: Express): Promise<void> {
    const registro = vi.spyOn(console, "error").mockImplementation(() => {});

    const respuesta = await request(app).post("/api/auth/login").send({ email: "ana@taller.test", password: "clave-de-ana" });

    esperarError(respuesta, 500, "Ocurrió un error inesperado. Inténtalo de nuevo");
    expect(registro).toHaveBeenCalledExactlyOnceWith(expect.any(Error));
  }

  it("base de datos apagada: responde 500 genérico y deja el detalle en el registro", async () => {
    await esperarErrorInterno(crearAppSinBase());
  });

  // Sin un límite de tiempo, la petición quedaría esperando para siempre.
  it.each([
    { caso: "no contesta al conectar", completaConexion: false },
    { caso: "deja de contestar después de conectar", completaConexion: true },
  ])("base de datos que $caso: responde igual en vez de quedar esperando", async ({ completaConexion }) => {
    const postgres = await abrirPostgresMudo({ completaConexion });
    try {
      await esperarErrorInterno(crearAppSinBase(postgres.url));
    } finally {
      postgres.cerrar();
    }
  });
});
