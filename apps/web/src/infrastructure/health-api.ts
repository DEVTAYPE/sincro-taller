import { healthResponseSchema, type HealthResponse } from "@sincro/schemas";

export async function fetchHealth(): Promise<HealthResponse> {
  const response = await fetch("/api/health");
  // fetch solo falla por problemas de red: un 500 hay que convertirlo en error.
  if (!response.ok) {
    throw new Error(`La API respondió con código ${response.status}`);
  }
  return healthResponseSchema.parse(await response.json());
}
