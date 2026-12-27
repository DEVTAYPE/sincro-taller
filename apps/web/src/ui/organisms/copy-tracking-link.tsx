import { useState, type SyntheticEvent } from "react";
import { flushSync } from "react-dom";
import { Button } from "../atoms/button";
import { FormField } from "../molecules/form-field";

interface CopyTrackingLinkProps {
  trackingToken: string;
}

function selectAll({ currentTarget }: SyntheticEvent<HTMLTextAreaElement>): void {
  currentTarget.select();
}

export function CopyTrackingLink({ trackingToken }: CopyTrackingLinkProps) {
  const [result, setResult] = useState<"copied" | "failed" | null>(null);
  const address = `${window.location.origin}/seguimiento/${trackingToken}`;

  async function copy(): Promise<void> {
    // Un aviso igual al anterior no se anunciaría: primero se quita. flushSync porque sin portapapeles el
    // fallo es inmediato, y React juntaría los dos cambios en ninguno.
    flushSync(() => setResult(null));
    try {
      // Sin HTTPS y fuera de localhost no hay portapapeles, aunque su tipo diga lo contrario. Ese error
      // también termina en el catch.
      await navigator.clipboard.writeText(address);
      setResult("copied");
    } catch {
      setResult("failed");
    }
  }

  return (
    <>
      <Button variant="secondary" onClick={() => void copy()}>
        Copiar enlace de seguimiento
      </Button>
      {/* La región existe siempre: si apareciera ya con su texto, no se anunciaría. */}
      <div aria-live="polite" className="tracking-notice">
        {result === "copied" && <p className="notice notice--success">Enlace copiado</p>}
        {result === "failed" && <p className="notice notice--error">No pudimos copiar el enlace. Cópialo a mano</p>}
      </div>
      {/* Un campo y no un texto: se alcanza con Tab. Fuera de la región, para que no se lea letra por letra. De
          varias líneas porque en un celular no cabe en una. */}
      {result === "failed" && (
        <FormField
          multiline
          label="Enlace de seguimiento"
          rows={4}
          readOnly
          value={address}
          onFocus={selectAll}
          onClick={selectAll}
        />
      )}
    </>
  );
}
