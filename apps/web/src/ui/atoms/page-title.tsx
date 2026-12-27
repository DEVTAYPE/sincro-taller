import { useLayoutEffect, useRef, type RefObject } from "react";

interface PageTitleProps {
  children: string;
  // Para devolverle el foco si desaparece el control que lo tenía.
  ref?: RefObject<HTMLHeadingElement | null>;
}

export function PageTitle({ children, ref }: PageTitleProps) {
  const ownRef = useRef<HTMLHeadingElement>(null);
  const title = ref ?? ownRef;

  // Al cambiar de página, el navegador no mueve el foco: quedaría en un control que ya no existe.
  useLayoutEffect(() => title.current?.focus(), [title]);

  return (
    <h1 ref={title} tabIndex={-1} className="page-title">
      {children}
    </h1>
  );
}
