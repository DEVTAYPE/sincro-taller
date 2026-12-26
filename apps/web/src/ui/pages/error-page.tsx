import { isRouteErrorResponse, Link, useRouteError } from "react-router";
import { PageLayout } from "../templates/page-layout";

// Direcciones inexistentes y fallos al mostrar una página. Sin ella, React Router muestra la
// suya, en inglés.
export function ErrorPage() {
  const error = useRouteError();
  const isNotFound = isRouteErrorResponse(error) && error.status === 404;

  return (
    <PageLayout title={isNotFound ? "No encontramos esta página" : "Ocurrió un error inesperado"}>
      <Link to="/pedidos">Ir a los pedidos</Link>
    </PageLayout>
  );
}
