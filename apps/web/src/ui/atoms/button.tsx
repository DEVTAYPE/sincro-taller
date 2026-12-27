import type { ComponentProps } from "react";

interface ButtonProps extends ComponentProps<"button"> {
  variant?: "primary" | "secondary" | "danger";
}

// "button" por defecto: el valor del navegador es "submit", y enviaría el formulario que lo contenga.
export function Button({ variant = "primary", type = "button", ...props }: ButtonProps) {
  return <button {...props} type={type} className={`button button--${variant}`} />;
}
