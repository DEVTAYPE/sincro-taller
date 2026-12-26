// De campo a mensaje, con la misma forma que "errors" en las respuestas de la API.
export type FieldErrors = Partial<Record<string, string>>;

interface ValidationError {
  issues: { path: PropertyKey[]; message: string }[];
}

// Deja un solo mensaje por campo, el primero, igual que la API: así el formulario y la
// respuesta 400 dicen lo mismo.
export function toFieldErrors({ issues }: ValidationError): FieldErrors {
  const errors: FieldErrors = {};
  for (const { path, message } of issues) errors[path.join(".")] ??= message;
  return errors;
}
