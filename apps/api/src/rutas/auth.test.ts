import { loginSchema, respuestaErrorSchema } from "@sincro/schemas";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { crearAppSinBase } from "../pruebas/crearAppSinBase.ts";

const CORREO_VACIO = "Ingresa tu correo";
const CORREO_INVALIDO = "Ingresa un correo válido";
const PASSWORD_VACIA = "Ingresa tu contraseña";

// Lo mismo que verá el formulario, que valida con este esquema.
function mensajesDelEsquema(datos: unknown): Record<string, string> {
  const issues = loginSchema.safeParse(datos).error?.issues ?? [];
  return Object.fromEntries(issues.map(({ path, message }) => [path.join("."), message]));
}

describe("POST /api/auth/login con datos inválidos", () => {
  it.each([
    { caso: "campos ausentes", datos: {}, errores: { email: CORREO_VACIO, password: PASSWORD_VACIA } },
    { caso: "campos vacíos", datos: { email: "", password: "" }, errores: { email: CORREO_VACIO, password: PASSWORD_VACIA } },
    { caso: "correo inválido", datos: { email: "taller@", password: "clave" }, errores: { email: CORREO_INVALIDO } },
  ])("$caso: responde 400 con el mensaje del esquema en cada campo", async ({ datos, errores }) => {
    const respuesta = await request(crearAppSinBase()).post("/api/auth/login").send(datos);

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({ mensaje: "Revisa los datos ingresados", errores });
    expect(respuesta.body.errores).toEqual(mensajesDelEsquema(datos));
    expect(respuestaErrorSchema.safeParse(respuesta.body).success).toBe(true);
    expect(respuesta.headers["set-cookie"]).toBeUndefined();
  });

  it("sin cuerpo: responde igual que con los campos ausentes", async () => {
    const respuesta = await request(crearAppSinBase()).post("/api/auth/login");

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.errores).toEqual(mensajesDelEsquema({}));
  });
});
