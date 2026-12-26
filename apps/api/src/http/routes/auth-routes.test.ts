import { errorResponseSchema, loginSchema, sessionUserSchema } from "@sincro/schemas";
import { hash } from "bcryptjs";
import request, { type Response } from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createAppWithDatabase } from "../../testing/create-app-with-database.ts";
import { createAppWithoutDatabase } from "../../testing/create-app-without-database.ts";

const EMPTY_EMAIL = "Ingresa tu correo";
const INVALID_EMAIL = "Ingresa un correo válido";
const EMPTY_PASSWORD = "Ingresa tu contraseña";

// Lo mismo que verá el formulario, que valida con este esquema.
function schemaMessages(data: unknown): Record<string, string> {
  const issues = loginSchema.safeParse(data).error?.issues ?? [];
  return Object.fromEntries(issues.map(({ path, message }) => [path.join("."), message]));
}

describe("POST /api/auth/login con datos inválidos", () => {
  it.each([
    { scenario: "campos ausentes", data: {}, errors: { email: EMPTY_EMAIL, password: EMPTY_PASSWORD } },
    { scenario: "campos vacíos", data: { email: "", password: "" }, errors: { email: EMPTY_EMAIL, password: EMPTY_PASSWORD } },
    { scenario: "correo inválido", data: { email: "taller@", password: "clave" }, errors: { email: INVALID_EMAIL } },
  ])("$scenario: responde 400 con el mensaje del esquema en cada campo", async ({ data, errors }) => {
    const response = await request(createAppWithoutDatabase()).post("/api/auth/login").send(data);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ mensaje: "Revisa los datos ingresados", errores: errors });
    expect(response.body.errores).toEqual(schemaMessages(data));
    expect(errorResponseSchema.safeParse(response.body).success).toBe(true);
    expect(response.headers["set-cookie"]).toBeUndefined();
  });

  it("sin cuerpo: responde igual que con los campos ausentes", async () => {
    const response = await request(createAppWithoutDatabase()).post("/api/auth/login");

    expect(response.status).toBe(400);
    expect(response.body.errores).toEqual(schemaMessages({}));
  });
});

describe("sesión de un taller", () => {
  const { app, prisma } = createAppWithDatabase();
  // Solo comparte con la primera la base de datos: equivale a la API después de reiniciarla.
  const { app: restartedApp } = createAppWithDatabase();
  const { app: secureApp } = createAppWithDatabase({ secret: "solo-para-pruebas", secure: true });

  const EMAIL = "ana@taller.test";
  const PASSWORD = "clave-de-ana";
  const NO_SESSION = { mensaje: "Debes iniciar sesión", errores: {} };
  const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

  let user: { id: string; email: string; nombreTaller: string };

  beforeEach(async () => {
    // Costo mínimo de bcrypt: aquí solo importa que la contraseña coincida.
    const { id } = await prisma.usuario.create({
      data: { email: EMAIL, passwordHash: await hash(PASSWORD, 4), nombreTaller: "Taller Ana" },
    });
    user = { id, email: EMAIL, nombreTaller: "Taller Ana" };
  });

  function login(data = { email: EMAIL, password: PASSWORD }) {
    return request(app).post("/api/auth/login").send(data);
  }

  function getMe(cookie: string) {
    return request(app).get("/api/auth/me").set("Cookie", cookie);
  }

  // Los tipos dicen string, pero Node entrega una lista con un elemento por cookie.
  function cookieHeader(response: Response): string {
    return [response.headers["set-cookie"] ?? ""].flat().join("\n");
  }

  // Lo que el navegador devuelve en cada petición: "sesion=valor", sin los atributos.
  function cookieFrom(response: Response): string {
    const cookie = /^sesion=[^;]+/.exec(cookieHeader(response))?.[0];
    if (!cookie) throw new Error("La respuesta no trae la cookie de sesión");
    return cookie;
  }

  describe("con credenciales correctas", () => {
    it("responde 200 con el cuerpo exacto del contrato compartido", async () => {
      const response = await login();

      expect(response.status).toBe(200);
      // Igualdad exacta: comprueba también que el hash de la contraseña no se filtra.
      expect(response.body).toEqual(user);
      expect(sessionUserSchema.safeParse(response.body).success).toBe(true);
    });

    it("entrega una cookie HttpOnly y SameSite=Lax, sin Secure, que dura 7 días", async () => {
      const header = cookieHeader(await login());

      expect(header).toMatch(/; HttpOnly(;|$)/);
      expect(header).toMatch(/; SameSite=Lax(;|$)/);
      expect(header).not.toMatch(/; Secure(;|$)/);

      const expiresAt = Date.parse(/; Expires=([^;]+)/.exec(header)?.[1] ?? "");
      // Con un minuto de margen: la cabecera no lleva milisegundos.
      expect(Math.abs(expiresAt - Date.now() - SEVEN_DAYS_MS)).toBeLessThan(60_000);
    });

    it("con Secure activado, la cookie lo incluye y solo se entrega por HTTPS", async () => {
      // Supertest usa HTTP: se simula el proxy que atiende por HTTPS y lo avisa en la cabecera.
      secureApp.set("trust proxy", true);
      const loginOver = (protocol: string) =>
        request(secureApp).post("/api/auth/login").set("X-Forwarded-Proto", protocol).send({ email: EMAIL, password: PASSWORD });

      expect(cookieHeader(await loginOver("https"))).toMatch(/; Secure(;|$)/);
      expect((await loginOver("http")).headers["set-cookie"]).toBeUndefined();
    });

    it("acepta el correo con mayúsculas y espacios alrededor", async () => {
      const response = await login({ email: "  ANA@Taller.Test ", password: PASSWORD });

      expect(response.status).toBe(200);
      expect(response.body).toEqual(user);
    });

    it("la cookie identifica al mismo taller en /me", async () => {
      const response = await getMe(cookieFrom(await login()));

      expect(response.status).toBe(200);
      expect(response.body).toEqual(user);
    });

    it("la cookie sigue sirviendo después de reiniciar la API", async () => {
      const cookie = cookieFrom(await login());

      const response = await request(restartedApp).get("/api/auth/me").set("Cookie", cookie);

      expect(response.status).toBe(200);
      expect(response.body).toEqual(user);
    });

    it("iniciar otra vez entrega una cookie nueva e invalida la anterior", async () => {
      const previousCookie = cookieFrom(await login());
      const newCookie = cookieFrom(await login().set("Cookie", previousCookie));

      expect(newCookie).not.toBe(previousCookie);
      expect((await getMe(newCookie)).status).toBe(200);
      expect((await getMe(previousCookie)).status).toBe(401);
    });
  });

  it("contraseña errónea y correo inexistente dan la misma respuesta 401, sin sesión", async () => {
    const responses = [
      await login({ email: EMAIL, password: "otra-clave" }),
      await login({ email: "nadie@taller.test", password: PASSWORD }),
    ];

    for (const response of responses) {
      expect(response.status).toBe(401);
      expect(response.body).toEqual({ mensaje: "Correo o contraseña incorrectos", errores: {} });
      expect(response.headers["set-cookie"]).toBeUndefined();
    }
    expect(await prisma.sesion.count()).toBe(0);
  });

  describe("GET /api/auth/me", () => {
    it("sin cookie: responde 401", async () => {
      const response = await request(app).get("/api/auth/me");

      expect(response.status).toBe(401);
      expect(response.body).toEqual(NO_SESSION);
    });

    it("con un taller eliminado: responde 401", async () => {
      const cookie = cookieFrom(await login());
      await prisma.usuario.delete({ where: { id: user.id } });

      const response = await getMe(cookie);

      expect(response.status).toBe(401);
      expect(response.body).toEqual(NO_SESSION);
    });
  });

  describe("POST /api/auth/logout", () => {
    it("con sesión: responde 204, borra la cookie y la anterior deja de servir", async () => {
      const cookie = cookieFrom(await login());

      const response = await request(app).post("/api/auth/logout").set("Cookie", cookie);

      expect(response.status).toBe(204);
      // El navegador borra la cookie al recibirla vacía y ya vencida.
      expect(cookieHeader(response)).toMatch(/^sesion=;.*Expires=Thu, 01 Jan 1970/);
      expect((await getMe(cookie)).status).toBe(401);
      expect(await prisma.sesion.count()).toBe(0);
    });

    it("sin sesión: responde 204", async () => {
      expect((await request(app).post("/api/auth/logout")).status).toBe(204);
    });
  });
});
