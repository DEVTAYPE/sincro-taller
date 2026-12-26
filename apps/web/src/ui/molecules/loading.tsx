interface LoadingProps {
  children: string;
}

// Sin role="status": esa región la pone quien lo usa, porque debe existir antes que su contenido
// para que el lector de pantalla anuncie el cambio.
export function Loading({ children }: LoadingProps) {
  return <p className="loading">{children}</p>;
}
