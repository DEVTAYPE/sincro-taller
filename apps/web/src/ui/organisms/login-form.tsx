import { loginSchema } from "@sincro/schemas";
import { useState, type SubmitEvent } from "react";
import { flushSync } from "react-dom";
import { useLogin } from "../../application/use-login";
import { toFieldErrors, type FieldErrors } from "../../domain/field-errors";
import { Button } from "../atoms/button";
import { FormField } from "../molecules/form-field";

export function LoginForm() {
  const login = useLogin();
  const [errors, setErrors] = useState<FieldErrors>({});

  function handleSubmit(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (login.isPending) return;

    const form = event.currentTarget;
    const result = loginSchema.safeParse(Object.fromEntries(new FormData(form)));
    if (!result.success) {
      // Quita el aviso del envío anterior: ya no corresponde a lo que está escrito.
      login.reset();
      // Primero se quitan los anteriores: un lector de pantalla no repite un mensaje que no cambió.
      flushSync(() => setErrors({}));
      // Los errores se escriben antes de mover el foco, para que el lector de pantalla los lea.
      flushSync(() => setErrors(toFieldErrors(result.error)));
      form.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
      return;
    }
    setErrors({});
    login.mutate(result.data);
  }

  return (
    // noValidate: los mensajes son los del esquema compartido y no los del navegador.
    // onSubmit y no action: con action, React vacía los campos después de cada envío.
    <form noValidate onSubmit={handleSubmit} className="login-form">
      {login.isError && (
        <p role="alert" className="notice notice--error">
          {login.error.message}
        </p>
      )}
      <FormField label="Correo" name="email" type="email" autoComplete="username" error={errors.email} />
      <FormField label="Contraseña" name="password" type="password" autoComplete="current-password" error={errors.password} />
      {/* aria-disabled y no disabled, que quitaría el foco del botón durante el envío. */}
      <Button type="submit" aria-disabled={login.isPending}>
        Ingresar
      </Button>
      {/* Fuera del botón: al enviar con Enter el foco está en un campo, y su texto no se leería. */}
      <p role="status">{login.isPending && "Ingresando…"}</p>
    </form>
  );
}
