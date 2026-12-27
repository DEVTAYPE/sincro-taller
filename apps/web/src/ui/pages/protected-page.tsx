import { Navigate, NavigationType, Outlet, useLocation, useNavigationType } from "react-router";
import { useSession } from "../../application/use-session";
import { readNotice } from "../../domain/notice";
import { ErrorState } from "../molecules/error-state";
import { Loading } from "../molecules/loading";
import { AppHeader } from "../organisms/app-header";
import { PageLayout } from "../templates/page-layout";

// Quien protege los datos es la API: esto evita mostrar una pantalla que no podría cargarlos.
export function ProtectedPage() {
  const session = useSession();
  const { pathname, search, state } = useLocation();
  const navigationType = useNavigationType();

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
      <PageLayout title="Sincro Taller">
        <ErrorState message={session.error.message} onRetry={() => void session.refetch()} />
      </PageLayout>
    );
  }

  // En el estado del historial y no en la URL: un enlace no puede elegir el destino.
  if (!session.data) return <Navigate to="/login" replace state={{ from: pathname + search }} />;

  // El estado del historial sobrevive a una recarga y a «Atrás», que llegan como POP: sin esto, el
  // aviso se repetiría.
  const notice = navigationType === NavigationType.Pop ? null : readNotice(state);

  return (
    <>
      <AppHeader workshopName={session.data.workshopName} />
      {/* Aquí y no en cada página: la región debe existir antes que su texto para que un lector de
          pantalla lo lea. Sin role="status", que las páginas ya usan para lo suyo. */}
      <div aria-live="polite" className="page-notice">
        {notice && <p className="notice notice--success">{notice}</p>}
      </div>
      <Outlet />
    </>
  );
}
