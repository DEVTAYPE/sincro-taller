import {
  loginSchema,
  ORDER_STATUSES,
  orderQuerySchema,
  orderSchema,
  solesToCents,
  statusChangeSchema,
  trackingResponseSchema,
  type ErrorResponse,
  type OrderInput,
  type OrderListResponse,
  type OrderResponse,
  type SessionUser,
  type TrackingResponse,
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

// Lo que la API guarda y calcula a partir de lo que envía el formulario.
function toOrderFields({ total, deposit, ...fields }: OrderInput) {
  const totalCents = solesToCents(total);
  const depositCents = solesToCents(deposit);
  return { ...fields, totalCents, depositCents, balanceCents: totalCents - depositCents };
}

// Solo entre los del taller de la sesión: el de otro responde igual que uno inexistente.
function findOrder(user: SessionUser, id: string): OrderResponse | undefined {
  return orders.get(user.id)?.find((order) => order.id === id);
}

// Guarda una copia con los cambios: el pedido que armó la prueba sigue igual, y se puede comparar con él.
function updateOrder(user: SessionUser, order: OrderResponse, changes: Partial<OrderResponse>): OrderResponse {
  const updated = { ...order, ...changes };
  setOrders(user, (orders.get(user.id) ?? []).map((item) => (item === order ? updated : item)));
  return updated;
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
    const order = buildOrder(toOrderFields(orderSchema.parse(await request.json())));
    setOrders(session, [...(orders.get(session.id) ?? []), order]);
    return HttpResponse.json(order, { status: 201 });
  }),

  http.get<{ id: string }, DefaultBodyType, OrderResponse | ErrorResponse>("/api/orders/:id", ({ params }) => {
    if (!session) return errorResponse(401, "Debes iniciar sesión");
    const order = findOrder(session, params.id);
    return order ? HttpResponse.json(order) : errorResponse(404, "No encontramos el pedido");
  }),

  http.put<{ id: string }, DefaultBodyType, OrderResponse | ErrorResponse>("/api/orders/:id", async ({ params, request }) => {
    if (!session) return errorResponse(401, "Debes iniciar sesión");
    const order = findOrder(session, params.id);
    if (!order) return errorResponse(404, "No encontramos el pedido");
    return HttpResponse.json(updateOrder(session, order, toOrderFields(orderSchema.parse(await request.json()))));
  }),

  http.patch<{ id: string }, DefaultBodyType, OrderResponse | ErrorResponse>("/api/orders/:id/status", async ({ params, request }) => {
    if (!session) return errorResponse(401, "Debes iniciar sesión");
    const { status } = statusChangeSchema.parse(await request.json());
    if (request.headers.get("X-Simulate-Failure") === "1") return errorResponse(500, "Ocurrió un error inesperado. Inténtalo de nuevo");
    const order = findOrder(session, params.id);
    if (!order) return errorResponse(404, "No encontramos el pedido");
    const isNext = ORDER_STATUSES.indexOf(status) === ORDER_STATUSES.indexOf(order.status) + 1;
    if (!isNext) return errorResponse(409, "El pedido no puede pasar a ese estado");
    return HttpResponse.json(updateOrder(session, order, { status }));
  }),

  http.delete<{ id: string }>("/api/orders/:id", ({ params }) => {
    if (!session) return errorResponse(401, "Debes iniciar sesión");
    const order = findOrder(session, params.id);
    if (!order) return errorResponse(404, "No encontramos el pedido");
    setOrders(session, (orders.get(session.id) ?? []).filter((item) => item !== order));
    return new HttpResponse(null, { status: 204 });
  }),

  // Sin sesión, como quien abre el enlace: busca entre los pedidos de todos los talleres. El esquema deja
  // solo los cuatro campos que envía la API.
  http.get<{ token: string }, DefaultBodyType, TrackingResponse | ErrorResponse>("/api/tracking/:token", ({ params }) => {
    const order = [...orders.values()].flat().find(({ trackingToken }) => trackingToken === params.token);
    return order ? HttpResponse.json(trackingResponseSchema.parse(order)) : errorResponse(404, "Este enlace no es válido");
  }),
);
