import type { Schema } from "@sincro/schemas";

// Lo mismo que verá el formulario, que valida con el mismo esquema: el primer mensaje de cada campo.
export function schemaMessages(schema: Schema<unknown>, data: unknown): Record<string, string> {
  const messages: Record<string, string> = {};
  for (const { path, message } of schema.safeParse(data).error?.issues ?? []) {
    messages[path.join(".")] ??= message;
  }
  return messages;
}
