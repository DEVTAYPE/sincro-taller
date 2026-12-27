import { screen } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import { errorOf } from "./error-of";

// Todos los campos del formulario de pedido, en el orden de la pantalla.
export const LABELS = [
  "Cliente",
  "Teléfono",
  "Prenda",
  "Fecha de entrega",
  "Busto",
  "Cintura",
  "Cadera",
  "Largo",
  "Cuello",
  "Pecho",
  "Hombro",
  "Manga",
  "Tiro",
  "Total en soles",
  "Adelanto en soles",
  "Notas (opcional)",
];

export const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label);
export const balance = () => screen.getByText(/^Saldo/).textContent;

// Un dato de cada campo junto a su etiqueta, sin los campos que no lo tienen.
function readFields(read: (field: HTMLInputElement) => string | null): Record<string, string> {
  const found: Record<string, string> = {};
  for (const label of LABELS) {
    const value = read(field(label));
    if (value) found[label] = value;
  }
  return found;
}

export const written = () => readFields((input) => input.value);
export const errors = () => readFields(errorOf);

// Pega cada texto: letra por letra tardaría mucho más. La escritura la cubre la prueba del teclado.
export async function fill(user: UserEvent, values: Record<string, string>): Promise<void> {
  for (const [label, value] of Object.entries(values)) {
    await user.clear(field(label));
    await user.paste(value);
  }
}
