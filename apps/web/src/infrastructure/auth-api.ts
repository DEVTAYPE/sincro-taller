import { sessionUserSchema, type LoginInput, type SessionUser } from "@sincro/schemas";
import { ApiError, request, send } from "./api-client";

// No tener sesión es una respuesta válida y no un fallo: por eso el 401 es null. Los demás
// errores se propagan, para no tratar como desconectado a quien sí tiene sesión.
export async function fetchSession(signal?: AbortSignal): Promise<SessionUser | null> {
  try {
    return await request(sessionUserSchema, "/api/auth/me", { signal });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

export function logIn(input: LoginInput): Promise<SessionUser> {
  return request(sessionUserSchema, "/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

export async function logOut(): Promise<void> {
  await send("/api/auth/logout", { method: "POST" });
}
