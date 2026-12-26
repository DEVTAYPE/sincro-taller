import { loginSchema, respuestaErrorSchema, usuarioSesionSchema } from "@sincro/schemas";
import { hash } from "bcryptjs";
import request, { type Response } from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { crearAppConBase } from "../../testing/create-app-with-database.ts";
import { crearAppSinBase } from "../../testing/create-app-without-database.ts";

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

describe("sesión de un taller", () => {
  const { app, prisma } = crearAppConBase();
  // Solo comparte con la primera la base de datos: equivale a la API después de reiniciarla.
  const { app: appReiniciada } = crearAppConBase();
  const { app: appSegura } = crearAppConBase({ secreto: "solo-para-pruebas", segura: true });

  const EMAIL = "ana@taller.test";
  const PASSWORD = "clave-de-ana";
  const SIN_SESION = { mensaje: "Debes iniciar sesión", errores: {} };
  const SIETE_DIAS_MS = 7 * 24 * 60 * 60 * 1000;

  let taller: { id: string; email: string; nombreTaller: string };

  beforeEach(async () => {
    // Costo mínimo de bcrypt: aquí solo importa que la contraseña coincida.
    const { id } = await prisma.usuario.create({
      data: { email: EMAIL, passwordHash: await hash(PASSWORD, 4), nombreTaller: "Taller Ana" },
    });
    taller = { id, email: EMAIL, nombreTaller: "Taller Ana" };
  });

  function iniciarSesion(datos = { email: EMAIL, password: PASSWORD }) {
    return request(app).post("/api/auth/login").send(datos);
  }

  function consultarMe(cookie: string) {
    return request(app).get("/api/auth/me").set("Cookie", cookie);
  }

  // Los tipos dicen string, pero Node entrega una lista con un elemento por cookie.
  function cabeceraCookie(respuesta: Response): string {
    return [respuesta.headers["set-cookie"] ?? ""].flat().join("\n");
  }

  // Lo que el navegador devuelve en cada petición: "sesion=valor", sin los atributos.
  function cookieDe(respuesta: Response): string {
    const cookie = /^sesion=[^;]+/.exec(cabeceraCookie(respuesta))?.[0];
    if (!cookie) throw new Error("La respuesta no trae la cookie de sesión");
    return cookie;
  }

  describe("con credenciales correctas", () => {
    it("responde 200 con el cuerpo exacto del contrato compartido", async () => {
      const respuesta = await iniciarSesion();

      expect(respuesta.status).toBe(200);
      // Igualdad exacta: comprueba también que el hash de la contraseña no se filtra.
      expect(respuesta.body).toEqual(taller);
      expect(usuarioSesionSchema.safeParse(respuesta.body).success).toBe(true);
    });

    it("entrega una cookie HttpOnly y SameSite=Lax, sin Secure, que dura 7 días", async () => {
      const cabecera = cabeceraCookie(await iniciarSesion());

      expect(cabecera).toMatch(/; HttpOnly(;|$)/);
      expect(cabecera).toMatch(/; SameSite=Lax(;|$)/);
      expect(cabecera).not.toMatch(/; Secure(;|$)/);

      const vence = Date.parse(/; Expires=([^;]+)/.exec(cabecera)?.[1] ?? "");
      // Con un minuto de margen: la cabecera no lleva milisegundos.
      expect(Math.abs(vence - Date.now() - SIETE_DIAS_MS)).toBeLessThan(60_000);
    });

    it("con Secure activado, la cookie lo incluye y solo se entrega por HTTPS", async () => {
      // Supertest usa HTTP: se simula el proxy que atiende por HTTPS y lo avisa en la cabecera.
      appSegura.set("trust proxy", true);
      const entrar = (protocolo: string) =>
        request(appSegura).post("/api/auth/login").set("X-Forwarded-Proto", protocolo).send({ email: EMAIL, password: PASSWORD });

      expect(cabeceraCookie(await entrar("https"))).toMatch(/; Secure(;|$)/);
      expect((await entrar("http")).headers["set-cookie"]).toBeUndefined();
    });

    it("acepta el correo con mayúsculas y espacios alrededor", async () => {
      const respuesta = await iniciarSesion({ email: "  ANA@Taller.Test ", password: PASSWORD });

      expect(respuesta.status).toBe(200);
      expect(respuesta.body).toEqual(taller);
    });

    it("la cookie identifica al mismo taller en /me", async () => {
      const respuesta = await consultarMe(cookieDe(await iniciarSesion()));

      expect(respuesta.status).toBe(200);
      expect(respuesta.body).toEqual(taller);
    });

    it("la cookie sigue sirviendo después de reiniciar la API", async () => {
      const cookie = cookieDe(await iniciarSesion());

      const respuesta = await request(appReiniciada).get("/api/auth/me").set("Cookie", cookie);

      expect(respuesta.status).toBe(200);
      expect(respuesta.body).toEqual(taller);
    });

    it("iniciar otra vez entrega una cookie nueva e invalida la anterior", async () => {
      const anterior = cookieDe(await iniciarSesion());
      const nueva = cookieDe(await iniciarSesion().set("Cookie", anterior));

      expect(nueva).not.toBe(anterior);
      expect((await consultarMe(nueva)).status).toBe(200);
      expect((await consultarMe(anterior)).status).toBe(401);
    });
  });

  it("contraseña errónea y correo inexistente dan la misma respuesta 401, sin sesión", async () => {
    const respuestas = [
      await iniciarSesion({ email: EMAIL, password: "otra-clave" }),
      await iniciarSesion({ email: "nadie@taller.test", password: PASSWORD }),
    ];

    for (const respuesta of respuestas) {
      expect(respuesta.status).toBe(401);
      expect(respuesta.body).toEqual({ mensaje: "Correo o contraseña incorrectos", errores: {} });
      expect(respuesta.headers["set-cookie"]).toBeUndefined();
    }
    expect(await prisma.sesion.count()).toBe(0);
  });

  describe("GET /api/auth/me", () => {
    it("sin cookie: responde 401", async () => {
      const respuesta = await request(app).get("/api/auth/me");

      expect(respuesta.status).toBe(401);
      expect(respuesta.body).toEqual(SIN_SESION);
    });

    it("con un taller eliminado: responde 401", async () => {
      const cookie = cookieDe(await iniciarSesion());
      await prisma.usuario.delete({ where: { id: taller.id } });

      const respuesta = await consultarMe(cookie);

      expect(respuesta.status).toBe(401);
      expect(respuesta.body).toEqual(SIN_SESION);
    });
  });

  describe("POST /api/auth/logout", () => {
    it("con sesión: responde 204, borra la cookie y la anterior deja de servir", async () => {
      const cookie = cookieDe(await iniciarSesion());

      const respuesta = await request(app).post("/api/auth/logout").set("Cookie", cookie);

      expect(respuesta.status).toBe(204);
      // El navegador borra la cookie al recibirla vacía y ya vencida.
      expect(cabeceraCookie(respuesta)).toMatch(/^sesion=;.*Expires=Thu, 01 Jan 1970/);
      expect((await consultarMe(cookie)).status).toBe(401);
      expect(await prisma.sesion.count()).toBe(0);
    });

    it("sin sesión: responde 204", async () => {
      expect((await request(app).post("/api/auth/logout")).status).toBe(204);
    });
  });
});
