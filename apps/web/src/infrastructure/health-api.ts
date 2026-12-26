import { healthResponseSchema, type HealthResponse } from "@sincro/schemas";
import { request } from "./api-client";

export function fetchHealth(): Promise<HealthResponse> {
  return request(healthResponseSchema, "/api/health");
}
