interface PageTitleProps {
  children: string;
}

// Al cambiar de página, el navegador no mueve el foco: quedaría en un control que ya no existe.
// Va fuera del componente para que React no la llame otra vez en cada actualización.
function focusOnMount(title: HTMLHeadingElement | null): void {
  title?.focus();
}

export function PageTitle({ children }: PageTitleProps) {
  return (
    <h1 ref={focusOnMount} tabIndex={-1} className="page-title">
      {children}
    </h1>
  );
}
