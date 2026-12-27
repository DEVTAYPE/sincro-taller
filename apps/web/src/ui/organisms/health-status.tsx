import { useHealth } from "../../application/use-health";

export function HealthStatus() {
  const { isPending, isError } = useHealth();

  if (isError) {
    // La clave crea un elemento nuevo. Sin ella, React reutiliza el de carga y solo le cambia el rol,
    // que no siempre se anuncia.
    return <p key="error" role="alert">No pudimos conectar con el servicio. Inténtalo de nuevo más tarde.</p>;
  }

  // Un solo elemento para carga y éxito: los lectores de pantalla anuncian
  // el cambio de texto dentro de una región que ya existe.
  return <p role="status">{isPending ? "Comprobando el servicio…" : "El servicio funciona correctamente."}</p>;
}
