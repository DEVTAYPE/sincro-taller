import type { OrderQuery } from "@sincro/schemas";
import type { ChangeEvent } from "react";
import { useSearchParams } from "react-router";
import { toSearchParams } from "../../domain/order-query";
import { FormField } from "../molecules/form-field";

interface OrderSearchProps {
  query: OrderQuery;
}

export function OrderSearch({ query }: OrderSearchProps) {
  const [searchParams, setSearchParams] = useSearchParams();

  function handleChange(event: ChangeEvent<HTMLInputElement>): void {
    // replace: con una entrada por letra, «Atrás» borraría la búsqueda de una en una.
    // flushSync: React Router cambia la URL en una transición. Mientras tanto, React devolvería al
    // campo su texto anterior y el cursor saltaría al final.
    setSearchParams(toSearchParams({ ...query, q: event.target.value, page: 1 }), { replace: true, flushSync: true });
  }

  return (
    <div role="search" className="order-search">
      {/* El texto de la URL y no query.q, que viene sin espacios alrededor: el de «Salud Paredes»
          desaparecería al escribirlo. */}
      <FormField label="Buscar por cliente" type="search" value={searchParams.get("q") ?? ""} onChange={handleChange} />
    </div>
  );
}
