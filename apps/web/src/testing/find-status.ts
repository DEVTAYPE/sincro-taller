import { screen, waitFor } from "@testing-library/react";
import { expect } from "vitest";

// Espera el mensaje de la región que anuncian los lectores de pantalla.
export async function findStatus(message: string): Promise<void> {
  await waitFor(() => expect(screen.getByRole("status").textContent).toBe(message));
}
