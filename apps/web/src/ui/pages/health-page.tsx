import { useQuery } from "@tanstack/react-query";
import { fetchHealth } from "../../infrastructure/health-api";

export function HealthPage() {
  return (
    <main>
      <h1>Sincro Taller</h1>
      <HealthStatus />
    </main>
  );
}

function HealthStatus() {
  const { isPending, isError } = useQuery({
    queryKey: ["health"],
    queryFn: fetchHealth,
    // Los reintentos por defecto dejarían la página unos 7 segundos en carga.
    retry: false,
  });

  if (isError) {
    return <p role="alert">No pudimos conectar con el servicio. Inténtalo de nuevo más tarde.</p>;
  }

  // Un solo elemento para carga y éxito: los lectores de pantalla anuncian
  // el cambio de texto dentro de una región que ya existe.
  return <p role="status">{isPending ? "Comprobando el servicio…" : "El servicio funciona correctamente."}</p>;
}
