import { screen } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import { PASSWORD, rosa } from "./server";

export async function logIn(user: UserEvent, workshop = rosa): Promise<void> {
  await user.type(await screen.findByLabelText("Correo"), workshop.email);
  await user.type(screen.getByLabelText("Contraseña"), PASSWORD);
  await user.click(screen.getByRole("button", { name: "Ingresar" }));
}
