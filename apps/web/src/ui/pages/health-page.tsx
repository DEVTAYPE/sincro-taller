import { useQuery } from "@tanstack/react-query";
import { consultarSalud } from "../../infrastructure/health-api";

export function PaginaSalud() {
  return (
    <main>
      <h1>Sincro Taller</h1>
      <EstadoSalud />
    </main>
  );
}

function EstadoSalud() {
  const { isPending, isError } = useQuery({
    queryKey: ["salud"],
    queryFn: consultarSalud,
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
