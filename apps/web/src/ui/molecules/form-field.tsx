import { useId, type ComponentProps } from "react";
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
  const attributes = {
    id,
    "aria-invalid": error ? true : undefined,
    // Hace que el lector de pantalla lea el error al llegar al campo.
    "aria-describedby": error ? errorId : undefined,
    // Es de este componente y no de HTML: no debe llegar al elemento.
    multiline: undefined,
  };

  return (
    <div className="form-field">
      <label htmlFor={id}>{label}</label>
      {control.multiline ? <TextArea {...control} {...attributes} /> : <TextInput {...control} {...attributes} />}
      {/* Existe siempre: si el foco ya estaba en el campo no se mueve, y el lector de pantalla solo se
          entera del error por el cambio en esta región. */}
      <div aria-live="polite">
        {error && (
          <p id={errorId} className="form-field__error">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
