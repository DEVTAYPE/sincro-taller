import { useState } from "react";
import { Link, Navigate, NavigationType, Outlet, useLocation, useNavigationType } from "react-router";
import { useSession } from "../../application/use-session";
import { useWorkshopCheck } from "../../application/use-workshop-check";
import { readNotice, type OrderFailure } from "../../domain/notice";
import { ErrorState } from "../molecules/error-state";
import { Loading } from "../molecules/loading";
import { AppHeader } from "../organisms/app-header";
import { PageLayout } from "../templates/page-layout";

// En un celular, el botón que se pulsó puede estar a la vista y el aviso, más arriba, no.
function showInView(notice: HTMLElement | null): void {
  notice?.scrollIntoView({ block: "nearest" });
}

// Quien protege los datos es la API: esto evita mostrar una pantalla que no podría cargarlos.
export function ProtectedPage() {
  const session = useSession();
  useWorkshopCheck();
  // El taller con el que se abrió. Pasar por el login desmonta esta página: si cambia estando abierta, otro
  // inició sesión en otra pestaña.
  const [workshopId, setWorkshopId] = useState<string>();
  if (session.data && !workshopId) setWorkshopId(session.data.id);
  const { pathname, search, state } = useLocation();
  const navigationType = useNavigationType();
  // Vive aquí y no en la ficha, que puede cerrarse antes del fallo. Pasar por el login desmonta esta página:
  // otro taller nunca lo ve.
  const [failure, setFailure] = useState<OrderFailure | null>(null);
  const [failurePath, setFailurePath] = useState(pathname);
  if (failurePath !== pathname) {
    setFailurePath(pathname);
    setFailure(null);
  }

  if (session.isPending) {
    return (
      <PageLayout>
        <div role="status">
          <Loading>Comprobando tu sesión…</Loading>
        </div>
      </PageLayout>
    );
  }

  if (session.isError) {
    return (
      <PageLayout title="No pudimos comprobar tu sesión">
        <ErrorState message={session.error.message} onRetry={() => void session.refetch()} />
      </PageLayout>
    );
  }

  // En el estado del historial y no en la URL: un enlace no puede elegir el destino.
  if (!session.data) return <Navigate to="/login" replace state={{ from: pathname + search }} />;

  if (workshopId && workshopId !== session.data.id) {
    return (
      <PageLayout title="Cambió el taller de la sesión">
        <p>{session.data.workshopName} inició sesión en otra pestaña. Lo que no se había guardado aquí se descartó.</p>
        {/* Recarga la página: la pestaña empieza de cero con el taller nuevo. */}
        <Link to="/pedidos" reloadDocument className="button button--primary">
          Ir a los pedidos
        </Link>
      </PageLayout>
    );
  }

  // El estado del historial sobrevive a una recarga y a «Atrás», que llegan como POP: sin esto, el
  // aviso se repetiría.
  const notice = navigationType === NavigationType.Pop ? null : readNotice(state);
  const isFailureSheet = pathname === `/pedidos/${failure?.orderId}`;

  return (
    <>
      <AppHeader workshopName={session.data.workshopName} />
      {/* Aquí y no en cada página: la región debe existir antes que su texto para que un lector de
          pantalla lo lea. Sin role="status", que las páginas ya usan para lo suyo. */}
      <div aria-live="polite" className="page-notice">
        {notice && <p className="notice notice--success">{notice}</p>}
        {/* Si el pedido ya no existe, su ficha lo dice: el aviso lo repetiría. */}
        {failure && !(isFailureSheet && failure.isMissing) && (
          // Fuera de la ficha no se desplaza: movería el listado o el formulario que se está usando.
          <p ref={isFailureSheet ? showInView : undefined} className="notice notice--error">
            {failure.message}
          </p>
        )}
      </div>
      <Outlet context={setFailure} />
    </>
  );
}
