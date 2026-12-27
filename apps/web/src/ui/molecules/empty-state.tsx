import type { ReactNode } from "react";

interface EmptyStateProps {
  message: string;
  // El enlace para salir de este estado, si lo hay.
  children?: ReactNode;
}

// Sin role="status", por el mismo motivo que Loading.
export function EmptyState({ message, children }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <p>{message}</p>
      {children}
    </div>
  );
}
