import { useParams } from "react-router";
import { useTracking } from "../../application/use-tracking";
import { ErrorState } from "../molecules/error-state";
import { Loading } from "../molecules/loading";
import { TrackingSummary } from "../organisms/tracking-summary";
import { PageLayout } from "../templates/page-layout";

// Sin datos del pedido: el título de la pestaña queda en el historial del navegador.
const TITLE = "Seguimiento del pedido";

function TrackingContent() {
  const { token = "" } = useParams();
  const { tracking, failure, refetch } = useTracking(token);

  if (failure?.isNotFound) {
    return (
      // key: si el taller elimina el pedido con la página abierta, este título es un elemento nuevo y recibe el foco.
      <PageLayout key="invalid-link" title={failure.message}>
        <p>Pide al taller que te lo envíe otra vez</p>
      </PageLayout>
    );
  }

  // Antes que el error: si falla una actualización al volver a la pestaña, los datos siguen a la vista.
  if (tracking) {
    return (
      <PageLayout title={TITLE}>
        <TrackingSummary tracking={tracking} />
      </PageLayout>
    );
  }

  // Como OrderFallback, pero sin su enlace a los pedidos: quien abre esta página no es del taller.
  return (
    // La carga no lleva título: el que llega con la respuesta es nuevo y recibe el foco.
    <PageLayout title={failure ? "No pudimos cargar el pedido" : undefined} tabTitle={failure ? undefined : TITLE}>
      {/* La región sigue ahí durante el error: si al reintentar apareciera ya con su texto, no siempre se anunciaría. */}
      <div role="status">{!failure && <Loading>Cargando el pedido…</Loading>}</div>
      {failure && <ErrorState message={failure.message} onRetry={() => void refetch()} />}
    </PageLayout>
  );
}

export function TrackingPage() {
  return (
    <>
      {/* React lo lleva a <head>. Fuera del contenido, para que esté también en la carga, el error y el enlace no válido. */}
      <meta name="robots" content="noindex" />
      <TrackingContent />
    </>
  );
}
