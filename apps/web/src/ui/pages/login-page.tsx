import { Navigate, useLocation } from "react-router";
import { useSession } from "../../application/use-session";
import { readReturnPath } from "../../domain/return-path";
import { Loading } from "../molecules/loading";
import { LoginForm } from "../organisms/login-form";
import { PageLayout } from "../templates/page-layout";

export function LoginPage() {
  const session = useSession();
  const location = useLocation();

  // Sirve para quien acaba de iniciar sesión y para quien ya la tenía. "replace" evita que
  // «Atrás» lo devuelva al login.
  if (session.data) return <Navigate to={readReturnPath(location.state)} replace />;

  return (
    <PageLayout title="Iniciar sesión">
      <p>Entra a Sincro Taller con el correo de tu taller.</p>
      {/* Si la comprobación falla, el formulario se muestra igual: al enviarlo dará su aviso. */}
      {session.isPending ? (
        <div role="status">
          <Loading>Comprobando tu sesión…</Loading>
        </div>
      ) : (
        <LoginForm />
      )}
    </PageLayout>
  );
}
