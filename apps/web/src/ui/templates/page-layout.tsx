import type { ReactNode } from "react";
import { PageTitle } from "../atoms/page-title";

interface PageLayoutProps {
  // Sin título mientras no se sabe qué página se mostrará.
  title?: string;
  children?: ReactNode;
}

export function PageLayout({ title, children }: PageLayoutProps) {
  return (
    <main className="page">
      {title && <PageTitle>{title}</PageTitle>}
      {children}
    </main>
  );
}
