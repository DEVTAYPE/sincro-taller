import type { OrderListResponse, OrderQuery } from "@sincro/schemas";
import { useRef, type MouseEvent, type MouseEventHandler } from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import { useSearchOrders } from "../../application/use-search-orders";
import { getOrderListView, type OrderListView } from "../../domain/order-list-view";
import { readOrderQuery, toSearchParams } from "../../domain/order-query";
import { EmptyState } from "../molecules/empty-state";
import { ErrorState } from "../molecules/error-state";
import { Loading } from "../molecules/loading";
import { Pagination } from "../molecules/pagination";
import { StatusFilter } from "../molecules/status-filter";
import { OrderList } from "../organisms/order-list";
import { OrderSearch } from "../organisms/order-search";
import { PageLayout } from "../templates/page-layout";

function summarize({ total, page, totalPages }: OrderListResponse): string {
  return `${total} ${total === 1 ? "pedido" : "pedidos"}, página ${page} de ${totalPages}`;
}

interface ResultsMessageProps {
  view: OrderListView;
  query: OrderQuery;
  onNavigate: MouseEventHandler;
}

function ResultsMessage({ view, query, onNavigate }: ResultsMessageProps) {
  switch (view.kind) {
    case "loading":
      return <Loading>Cargando pedidos…</Loading>;
    case "list":
      return <p>{summarize(view.result)}</p>;
    case "out-of-range":
      return (
        <EmptyState message="Esta página de resultados no existe">
          <Link to={{ search: toSearchParams({ ...query, page: 1 }).toString() }} onClick={onNavigate} className="button button--secondary">
            Volver a la primera página
          </Link>
        </EmptyState>
      );
    case "no-matches":
      return (
        <EmptyState message="Ningún pedido coincide con estos filtros">
          <Link to="/pedidos" onClick={onNavigate} className="button button--secondary">
            Quitar filtros
          </Link>
        </EmptyState>
      );
    case "empty":
      return <EmptyState message="Aún no hay pedidos" />;
    // El error se anuncia con su propio role="alert", fuera de esta región.
    case "error":
      return null;
  }
}

export function OrdersPage() {
  const { pathname, search } = useLocation();
  const listPath = pathname + search;
  const [searchParams] = useSearchParams();
  const query = readOrderQuery(searchParams);
  const orders = useSearchOrders(query);
  const resultsTitle = useRef<HTMLHeadingElement>(null);

  // Al reintentar una lista que ya se había visto, TanStack Query conserva el error hasta la
  // respuesta: sin esto, pulsar «Reintentar» no cambiaría nada en la pantalla.
  const isRetrying = orders.isError && orders.isFetching;
  const error = isRetrying ? null : orders.error;
  // Al reintentar, la lista guardada vuelve a verse, pero no es la respuesta que se espera.
  const isUpdating = orders.isPlaceholderData || isRetrying;
  const view = getOrderListView({ query, error, data: orders.data, isPlaceholderData: orders.isPlaceholderData });

  // Para los controles que pueden desaparecer al usarlos: sin esto, el foco se perdería.
  function focusResults(): void {
    resultsTitle.current?.focus();
  }

  // Con una de estas teclas, el enlace se abre en otra pestaña o ventana y aquí no cambia nada.
  function handleNavigate({ ctrlKey, metaKey, shiftKey, altKey }: MouseEvent): void {
    if (!ctrlKey && !metaKey && !shiftKey && !altKey) focusResults();
  }

  function handleRetry(): void {
    focusResults();
    void orders.refetch();
  }

  return (
    <PageLayout title="Pedidos">
      {/* La dirección del listado viaja con el enlace, para volver con los mismos filtros. */}
      <Link to="/pedidos/nuevo" state={{ from: listPath }} className="button button--primary">
        Nuevo pedido
      </Link>
      <OrderSearch query={query} />
      <StatusFilter query={query} />
      <section className="results">
        <h2 ref={resultsTitle} tabIndex={-1} className="results__title">
          Resultados
        </h2>
        {/* La región existe siempre: si apareciera ya con su texto, no siempre se anunciaría. */}
        <div role="status">
          {isUpdating ? (
            <Loading immediate>Cargando pedidos…</Loading>
          ) : (
            // La clave crea un elemento nuevo con cada filtro: un lector de pantalla no repite un
            // mensaje igual al anterior, y dos estados pueden tener los mismos pedidos.
            <ResultsMessage key={toSearchParams(query).toString()} view={view} query={query} onNavigate={handleNavigate} />
          )}
        </div>
        {view.kind === "error" && <ErrorState message={view.message} onRetry={handleRetry} />}
        {view.kind === "list" && (
          <>
            <OrderList orders={view.result.orders} listPath={listPath} isUpdating={isUpdating} />
            {/* Hasta que llega la respuesta, el número de páginas es el de los filtros anteriores: se
                podría ofrecer una que no existe. */}
            {!isUpdating && <Pagination query={query} totalPages={view.result.totalPages} onNavigate={handleNavigate} />}
          </>
        )}
      </section>
    </PageLayout>
  );
}
