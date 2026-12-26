import { Navigate, Outlet, useLocation } from "react-router";
import { useSession } from "../../application/use-session";
import { ErrorState } from "../molecules/error-state";
import { Loading } from "../molecules/loading";
import { AppHeader } from "../organisms/app-header";
import { PageLayout } from "../templates/page-layout";

// Quien protege los datos es la API: esto evita mostrar una pantalla que no podría cargarlos.
export function ProtectedPage() {
  const session = useSession();
  const { pathname, search } = useLocation();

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

  return (
    <>
      <AppHeader workshopName={session.data.workshopName} />
      <Outlet />
    </>
  );
}
