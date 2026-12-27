import { Link } from "react-router";
import { ErrorState } from "../molecules/error-state";
import { Loading } from "../molecules/loading";
import { PageLayout } from "./page-layout";

interface OrderFallbackProps {
  // El de la página que espera el pedido. Al abrirla, el foco pasa al documento, y un lector de pantalla
  // lee este nombre.
  tabTitle: string;
  // null mientras se espera la respuesta.
  failure: { message: string; isNotFound: boolean } | null;
  // El listado del que se vino, con sus filtros.
  returnPath: string;
  onRetry: () => void;
}

// Lo que muestran la ficha y la edición mientras no tienen un pedido.
export function OrderFallback({ tabTitle, failure, returnPath, onRetry }: OrderFallbackProps) {
  if (failure?.isNotFound) {
    return (
      <PageLayout title="No encontramos el pedido">
        <Link to={returnPath} className="button button--secondary">
          Volver a los pedidos
        </Link>
      </PageLayout>
    );
  }

  return (
    // La carga no lleva título: el que llega con la respuesta siempre es nuevo y recibe el foco, también
    // si vuelve a fallar.
    <PageLayout title={failure ? "No pudimos cargar el pedido" : undefined} tabTitle={failure ? undefined : tabTitle}>
      {/* La región sigue ahí durante el error: si al reintentar apareciera ya con su texto, no siempre
          se anunciaría. */}
      <div role="status">{!failure && <Loading>Cargando el pedido…</Loading>}</div>
      {failure && <ErrorState message={failure.message} onRetry={onRetry} />}
    </PageLayout>
  );
}
