import {
  loginSchema,
  orderQuerySchema,
  orderSchema,
  solesToCents,
  type ErrorResponse,
  type OrderListResponse,
  type OrderResponse,
  type SessionUser,
} from "@sincro/schemas";
import { http, HttpResponse, type DefaultBodyType, type PathParams } from "msw";
import { setupServer } from "msw/node";
import { buildOrder } from "./build-order";

export const rosa: SessionUser = {
  id: "00000000-0000-4000-8000-000000000001",
  email: "rosa@taller.test",
  workshopName: "Taller Rosa",
};
export const manuel: SessionUser = {
  id: "00000000-0000-4000-8000-000000000002",
  email: "manuel@taller.test",
  workshopName: "Sastrería Manuel",
};
// La misma para los dos talleres.
export const PASSWORD = "costura-2026";

const PAGE_SIZE = 10;

let session: SessionUser | null = null;
const orders = new Map<string, OrderResponse[]>();

// Equivale a tener, o no, una cookie de sesión válida.
export function setSession(user: SessionUser | null): void {
  session = user;
}

export function setOrders(user: SessionUser, userOrders: OrderResponse[]): void {
  orders.set(user.id, userOrders);
}

export function resetData(): void {
  session = null;
  orders.clear();
}

export function errorResponse(status: number, message: string, errors: ErrorResponse["errors"] = {}) {
  return HttpResponse.json<ErrorResponse>({ message, errors }, { status });
}

// La única pieza falsa de las pruebas es la red. Recuerda la sesión y los pedidos de cada taller,
// como la API real, y cada prueba cambia con server.use la respuesta que le interesa.
export const server = setupServer(
  http.get("/api/health", () => HttpResponse.json({ status: "ok" })),

  http.get("/api/auth/me", () => (session ? HttpResponse.json(session) : errorResponse(401, "Debes iniciar sesión"))),

  http.post("/api/auth/login", async ({ request }) => {
    const { email, password } = loginSchema.parse(await request.json());
    const user = [rosa, manuel].find((workshop) => workshop.email === email);
    if (!user || password !== PASSWORD) return errorResponse(401, "Correo o contraseña incorrectos");
    setSession(user);
    return HttpResponse.json(user);
  }),

  http.post("/api/auth/logout", () => {
    setSession(null);
    return new HttpResponse(null, { status: 204 });
  }),

  http.get<PathParams, DefaultBodyType, OrderListResponse | ErrorResponse>("/api/orders", ({ request }) => {
    if (!session) return errorResponse(401, "Debes iniciar sesión");
    const { status, q, page } = orderQuerySchema.parse(Object.fromEntries(new URL(request.url).searchParams));
    const matches = (orders.get(session.id) ?? []).filter(
      (order) => (!status || order.status === status) && order.customerName.toLowerCase().includes(q.toLowerCase()),
    );
    return HttpResponse.json({
      orders: matches.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
      total: matches.length,
      page,
      totalPages: Math.ceil(matches.length / PAGE_SIZE),
    });
  }),

  http.post<PathParams, DefaultBodyType, OrderResponse | ErrorResponse>("/api/orders", async ({ request }) => {
    if (!session) return errorResponse(401, "Debes iniciar sesión");
    const { total, deposit, ...fields } = orderSchema.parse(await request.json());
    const totalCents = solesToCents(total);
    const depositCents = solesToCents(deposit);
    const order = buildOrder({ ...fields, totalCents, depositCents, balanceCents: totalCents - depositCents });
    setOrders(session, [...(orders.get(session.id) ?? []), order]);
    return HttpResponse.json(order, { status: 201 });
  }),
);
