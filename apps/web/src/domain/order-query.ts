import { orderQuerySchema, type OrderQuery } from "@sincro/schemas";

// El esquema nunca falla: un parámetro ausente o inválido vuelve a su valor predeterminado.
export function readOrderQuery(searchParams: URLSearchParams): OrderQuery {
  return orderQuerySchema.parse({
    status: searchParams.get("status"),
    q: searchParams.get("q"),
    page: searchParams.get("page"),
  });
}

// Sirve para la URL de la web y para la de la API, porque los parámetros se llaman igual. Sin
// los valores predeterminados, cada listado tiene una sola dirección.
export function toSearchParams({ status, q, page }: OrderQuery): URLSearchParams {
  const searchParams = new URLSearchParams();
  if (status) searchParams.set("status", status);
  if (q) searchParams.set("q", q);
  if (page > 1) searchParams.set("page", String(page));
  return searchParams;
}
