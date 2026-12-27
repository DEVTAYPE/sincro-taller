import type { ReactNode, RefObject } from "react";
import { PageTitle } from "../atoms/page-title";

interface PageLayoutProps {
  // Sin título mientras no se sabe qué página se mostrará.
  title?: string;
  // El nombre de la página en la pestaña, si no es el mismo título.
  tabTitle?: string;
  titleRef?: RefObject<HTMLHeadingElement | null>;
  children?: ReactNode;
}

export function PageLayout({ title, tabTitle = title, titleRef, children }: PageLayoutProps) {
  return (
    <main className="page">
      {/* React lo lleva a <head>. La página va primero: con muchas pestañas, el navegador corta el final. */}
      {tabTitle && <title>{`${tabTitle} | Sincro Taller`}</title>}
      {title && <PageTitle ref={titleRef}>{title}</PageTitle>}
      {children}
    </main>
  );
}
