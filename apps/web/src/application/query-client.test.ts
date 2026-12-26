import { expect, test } from "vitest";
import { ApiError } from "../infrastructure/api-client";
import { rosa } from "../testing/server";
import { createQueryClient } from "./query-client";
import { SESSION_KEY } from "./use-session";

async function failWith(status: number) {
  const queryClient = createQueryClient();
  queryClient.setQueryData(SESSION_KEY, rosa);
  const queryFn = () => Promise.reject(new ApiError(status, "Fallo"));
  await queryClient.fetchQuery({ queryKey: ["orders"], queryFn }).catch(() => undefined);
  return queryClient.getQueryData(SESSION_KEY);
}

test("un 401 en cualquier consulta termina la sesión", async () => {
  await expect(failWith(401)).resolves.toBeNull();
});

test("otro fallo no termina la sesión", async () => {
  await expect(failWith(500)).resolves.toEqual(rosa);
  await expect(failWith(0)).resolves.toEqual(rosa);
});
