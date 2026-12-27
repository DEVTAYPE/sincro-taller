import type { ReactNode } from "react";
import { PageTitle } from "../atoms/page-title";

interface PageLayoutProps {
  // Sin título mientras no se sabe qué página se mostrará.
  title?: string;
  // El nombre de la página en la pestaña, si no es el mismo título.
  tabTitle?: string;
  children?: ReactNode;
}

export function PageLayout({ title, tabTitle = title, children }: PageLayoutProps) {
  return (
    <main className="page">
      {/* React lo lleva a <head>. La página va primero: con muchas pestañas, el navegador corta el final. */}
      {tabTitle && <title>{`${tabTitle} | Sincro Taller`}</title>}
      {title && <PageTitle>{title}</PageTitle>}
      {children}
    </main>
  );
}
