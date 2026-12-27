import { useId, useState, type ComponentProps } from "react";
import { TextArea } from "../atoms/text-area";
import { TextInput } from "../atoms/text-input";

interface FieldProps {
  label: string;
  error?: string;
}

interface InputFieldProps extends FieldProps, ComponentProps<typeof TextInput> {
  multiline?: false;
}

interface TextAreaFieldProps extends FieldProps, ComponentProps<typeof TextArea> {
  multiline: true;
}

export function FormField({ label, error, ...control }: InputFieldProps | TextAreaFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const [hasFocus, setHasFocus] = useState(false);
  // Un error solo se anuncia si aparece con el foco en el campo. Se decide en ese momento: si el foco llega
  // un instante después, el lector de pantalla ya lo lee junto con el campo.
  const [last, setLast] = useState({ error, isAnnounced: false });
  if (last.error !== error) setLast({ error, isAnnounced: hasFocus });

  function handleBlur(): void {
    setHasFocus(false);
    // También al enviar: si el foco pasa a otro campo con error, solo ese debe leerse.
    setLast({ error, isAnnounced: false });
  }

  const attributes = {
    id,
    "aria-invalid": error ? true : undefined,
    // Hace que el lector de pantalla lea el error al llegar al campo.
    "aria-describedby": error ? errorId : undefined,
    // Es de este componente y no de HTML: no debe llegar al elemento.
    multiline: undefined,
  };

  const message = error && (
    <p id={errorId} className="form-field__error">
      {error}
    </p>
  );

  return (
    <div className="form-field" onFocus={() => setHasFocus(true)} onBlur={handleBlur}>
      <label htmlFor={id}>{label}</label>
      {control.multiline ? <TextArea {...control} {...attributes} /> : <TextInput {...control} {...attributes} />}
      <div>
        {!last.isAnnounced && message}
        {/* Existe siempre: si apareciera ya con el mensaje, podría no anunciarse. */}
        <div aria-live="polite">{last.isAnnounced && message}</div>
      </div>
    </div>
  );
}
