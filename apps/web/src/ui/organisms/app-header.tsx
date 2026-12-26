import { useLogout } from "../../application/use-logout";
import { Button } from "../atoms/button";

interface AppHeaderProps {
  workshopName: string;
}

export function AppHeader({ workshopName }: AppHeaderProps) {
  const logout = useLogout();

  function handleLogout(): void {
    if (!logout.isPending) logout.mutate();
  }

  return (
    <header className="app-header">
      <p className="app-header__workshop">{workshopName}</p>
      <Button variant="secondary" aria-disabled={logout.isPending} onClick={handleLogout}>
        Cerrar sesión
      </Button>
      {logout.isError && (
        <p role="alert" className="notice notice--error">
          No pudimos cerrar la sesión. Inténtalo de nuevo
        </p>
      )}
    </header>
  );
}
