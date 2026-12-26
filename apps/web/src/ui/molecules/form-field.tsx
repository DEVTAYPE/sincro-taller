import { useId, type ComponentProps } from "react";
import { TextInput } from "../atoms/text-input";

interface FormFieldProps extends ComponentProps<typeof TextInput> {
  label: string;
  error?: string;
}

export function FormField({ label, error, ...input }: FormFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className="form-field">
      <label htmlFor={id}>{label}</label>
      {/* aria-describedby hace que el lector de pantalla lea el error al llegar al campo. */}
      <TextInput {...input} id={id} aria-invalid={error ? true : undefined} aria-describedby={error ? errorId : undefined} />
      {error && (
        <p id={errorId} className="form-field__error">
          {error}
        </p>
      )}
    </div>
  );
}
