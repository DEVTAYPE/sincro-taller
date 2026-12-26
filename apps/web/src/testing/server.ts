import { loginSchema, type ErrorResponse, type SessionUser } from "@sincro/schemas";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

export const rosa: SessionUser = {
  id: "00000000-0000-4000-8000-000000000001",
  email: "rosa@taller.test",
  workshopName: "Taller Rosa",
};
export const PASSWORD = "costura-rosa-2026";

let session: SessionUser | null = null;

// Equivale a tener, o no, una cookie de sesión válida.
export function setSession(user: SessionUser | null): void {
  session = user;
}

export function errorResponse(status: number, message: string) {
  return HttpResponse.json<ErrorResponse>({ message, errors: {} }, { status });
}

// La única pieza falsa de las pruebas es la red. Recuerda la sesión, como la API real, y cada
// prueba cambia con server.use la respuesta que le interesa.
export const server = setupServer(
  http.get("/api/health", () => HttpResponse.json({ status: "ok" })),

  http.get("/api/auth/me", () => (session ? HttpResponse.json(session) : errorResponse(401, "Debes iniciar sesión"))),

  http.post("/api/auth/login", async ({ request }) => {
    const { email, password } = loginSchema.parse(await request.json());
    if (email !== rosa.email || password !== PASSWORD) return errorResponse(401, "Correo o contraseña incorrectos");
    setSession(rosa);
    return HttpResponse.json(rosa);
  }),

  http.post("/api/auth/logout", () => {
    setSession(null);
    return new HttpResponse(null, { status: 204 });
  }),
);
