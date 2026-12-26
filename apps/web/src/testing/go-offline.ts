import { onlineManager } from "@tanstack/react-query";
import { http, HttpResponse } from "msw";
import { onTestFinished } from "vitest";
import { server } from "./server";

// El navegador sabe que no tiene red, además de fallar cada petición. TanStack Query trata ese
// caso aparte: por defecto pausa las peticiones en vez de dejarlas fallar.
export function goOffline(): void {
  onlineManager.setOnline(false);
  server.use(http.all("/api/*", () => HttpResponse.error()));
  onTestFinished(() => onlineManager.setOnline(true));
}
