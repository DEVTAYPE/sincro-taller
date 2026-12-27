import type { ReactNode } from "react";

interface DatumProps {
  term: string;
  children: ReactNode;
}

export function Datum({ term, children }: DatumProps) {
  return (
    <div>
      <dt>{term}</dt>
      <dd>{children}</dd>
    </div>
  );
}
