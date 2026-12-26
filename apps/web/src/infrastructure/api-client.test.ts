import { healthResponseSchema } from "@sincro/schemas";
import { delay, http, HttpResponse } from "msw";
import { describe, expect, test } from "vitest";
import { server } from "../testing/server";
import { ApiError, request } from "./api-client";

const UNEXPECTED = "Ocurrió un error inesperado. Inténtalo de nuevo";

function requestHealth(signal?: AbortSignal) {
  return request(healthResponseSchema, "/api/health", { signal });
}

describe("request", () => {
  test("devuelve la respuesta que cumple el contrato", async () => {
    await expect(requestHealth()).resolves.toEqual({ status: "ok" });
  });

  test("usa el mensaje de la API si el error tiene el formato único", async () => {
    server.use(
      http.get("/api/health", () => HttpResponse.json({ message: "Debes iniciar sesión", errors: {} }, { status: 401 })),
    );

    const error = await requestHealth().catch((reason: unknown) => reason);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 401, message: "Debes iniciar sesión" });
  });

  test.each([
    ["un error que no es JSON", 502, () => new HttpResponse("<h1>Bad Gateway</h1>", { status: 502 })],
    ["un error con otra forma", 500, () => HttpResponse.json({ error: "Internal Server Error" }, { status: 500 })],
    ["un 200 que no cumple el contrato", 200, () => HttpResponse.json({ status: "otro" })],
    ["un 200 que no es JSON", 200, () => new HttpResponse("<!doctype html>")],
  ])("da un mensaje en español ante %s", async (_case, status, respond) => {
    server.use(http.get("/api/health", respond));

    const error = await requestHealth().catch((reason: unknown) => reason);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status, message: UNEXPECTED });
  });

  test("avisa si no hay conexión", async () => {
    server.use(http.get("/api/health", () => HttpResponse.error()));

    const error = await requestHealth().catch((reason: unknown) => reason);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 0, message: "No pudimos conectar con el servicio. Inténtalo de nuevo más tarde" });
  });

  test("no convierte una cancelación en un error para el usuario", async () => {
    server.use(http.get("/api/health", () => delay("infinite")));
    const controller = new AbortController();
    const response = requestHealth(controller.signal).catch((reason: unknown) => reason);
    controller.abort();

    const error = await response;
    expect(error).not.toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ name: "AbortError" });
  });
});
