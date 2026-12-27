import type { OrderQuery } from "@sincro/schemas";
import type { MouseEventHandler } from "react";
import { Link } from "react-router";
import { toSearchParams } from "../../domain/order-query";

interface PaginationProps {
  query: OrderQuery;
  totalPages: number;
  onNavigate: MouseEventHandler;
}

export function Pagination({ query, totalPages, onNavigate }: PaginationProps) {
  if (totalPages <= 1) return null;

  const pageLink = (page: number, text: string) => (
    <Link to={{ search: toSearchParams({ ...query, page }).toString() }} onClick={onNavigate} className="button button--secondary">
      {text}
    </Link>
  );

  return (
    <nav aria-label="Páginas" className="pagination">
      {query.page > 1 && pageLink(query.page - 1, "Anterior")}
      {query.page < totalPages && pageLink(query.page + 1, "Siguiente")}
    </nav>
  );
}
