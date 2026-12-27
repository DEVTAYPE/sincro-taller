import { screen, waitFor } from "@testing-library/react";
import { delay, http, HttpResponse } from "msw";
import { describe, expect, test, vi } from "vitest";
import { errorOf } from "../../testing/error-of";
import { goOffline } from "../../testing/go-offline";
import { logIn } from "../../testing/log-in";
import { recordAnnouncements } from "../../testing/record-announcements";
import { currentUrl, renderApp } from "../../testing/render-app";
import { returnToTab } from "../../testing/return-to-tab";
import { errorResponse, PASSWORD, rosa, server } from "../../testing/server";

const email = () => screen.getByLabelText<HTMLInputElement>("Correo");
const password = () => screen.getByLabelText<HTMLInputElement>("Contraseña");
const submit = () => screen.getByRole("button", { name: "Ingresar" });

async function openLogin() {
  const app = renderApp("/login");
  await screen.findByLabelText("Correo");
  return app;
}

// Reemplaza la respuesta del login y cuenta las peticiones que recibe.
function mockLogin(respond: () => Response | Promise<Response>) {
  const handler = vi.fn(respond);
  server.use(http.post("/api/auth/login", () => handler()));
  return handler;
}

describe("inicio de sesión", () => {
  test("con datos correctos muestra los pedidos y el nombre del taller", async () => {
    const { user } = await openLogin();
    await logIn(user);

    const title = await screen.findByRole("heading", { level: 1, name: "Pedidos" });
    expect(document.activeElement).toBe(title);
    expect(screen.getByText(rosa.workshopName)).toBeTruthy();
    expect(currentUrl()).toBe("/pedidos");
  });

  test("se completa y se envía solo con el teclado", async () => {
    const { user } = await openLogin();
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1, name: "Iniciar sesión" }));

    await user.tab();
    expect(document.activeElement).toBe(email());
    await user.keyboard(rosa.email);
    await user.tab();
    expect(document.activeElement).toBe(password());
    await user.keyboard(PASSWORD);
    await user.tab();
    expect(document.activeElement).toBe(submit());
    await user.tab({ shift: true });
    await user.keyboard("{Enter}");

    await screen.findByRole("heading", { level: 1, name: "Pedidos" });
  });
});

describe("errores junto a cada campo", () => {
  test("con los campos vacíos avisa en los dos, sin llamar a la API", async () => {
    const login = mockLogin(() => HttpResponse.json(rosa));
    const { user } = await openLogin();
    await user.click(submit());

    expect(errorOf(email())).toBe("Ingresa tu correo");
    expect(errorOf(password())).toBe("Ingresa tu contraseña");
    expect(document.activeElement).toBe(email());
    expect(login).not.toHaveBeenCalled();
  });

  test("con un correo inválido avisa solo en el correo", async () => {
    const { user } = await openLogin();
    await user.type(email(), "taller@");
    await user.type(password(), "secreta");
    await user.click(submit());

    expect(errorOf(email())).toBe("Ingresa un correo válido, como nombre@ejemplo.com");
    expect(errorOf(password())).toBeNull();
    expect(document.activeElement).toBe(email());
  });

  test("si solo falta la contraseña, el foco va a ella", async () => {
    const { user } = await openLogin();
    await user.type(email(), rosa.email);
    await user.click(submit());

    expect(errorOf(email())).toBeNull();
    expect(errorOf(password())).toBe("Ingresa tu contraseña");
    expect(document.activeElement).toBe(password());
  });

  // Un lector de pantalla ya lee cada error cuando el foco llega a su campo.
  test("al enviar con el botón, los mensajes no se anuncian aparte", async () => {
    const { user } = await openLogin();
    const announcements = recordAnnouncements();
    await user.click(submit());

    expect(document.activeElement).toBe(email());
    expect(announcements).toEqual([]);
  });

  // El foco ya está en el campo y no se mueve: sin un anuncio, un lector de pantalla no diría nada.
  test("al enviar con Enter desde la contraseña vacía, su mensaje se anuncia en cada envío", async () => {
    const { user } = await openLogin();
    await user.type(email(), rosa.email);
    await user.tab();
    const announcements = recordAnnouncements();
    await user.keyboard("{Enter}");

    expect(document.activeElement).toBe(password());
    expect(errorOf(password())).toBe("Ingresa tu contraseña");
    expect(announcements).toEqual(["Ingresa tu contraseña"]);
    await user.keyboard("{Enter}");
    expect(announcements).toEqual(["Ingresa tu contraseña", "Ingresa tu contraseña"]);
  });

  test("al corregir y enviar, los mensajes desaparecen y la petición se envía", async () => {
    const login = mockLogin(() => errorResponse(401, "Correo o contraseña incorrectos"));
    const { user } = await openLogin();
    await user.click(submit());
    await logIn(user);

    await screen.findByRole("alert");
    expect(errorOf(email())).toBeNull();
    expect(errorOf(password())).toBeNull();
    expect(login).toHaveBeenCalledTimes(1);
  });
});

describe("aviso general", () => {
  test("con credenciales incorrectas no señala un campo y conserva lo escrito", async () => {
    const { user } = await openLogin();
    await user.type(email(), rosa.email);
    await user.type(password(), "otra");
    await user.click(submit());

    expect((await screen.findByRole("alert")).textContent).toBe("Correo o contraseña incorrectos");
    expect(errorOf(email())).toBeNull();
    expect(errorOf(password())).toBeNull();
    expect(email().value).toBe(rosa.email);
    expect(document.activeElement).toBe(submit());
    expect(currentUrl()).toBe("/login");
  });

  test("el aviso desaparece si el siguiente envío tiene un campo inválido", async () => {
    const { user } = await openLogin();
    await user.type(email(), rosa.email);
    await user.type(password(), "otra");
    await user.click(submit());
    await screen.findByRole("alert");
    await user.clear(password());
    await user.click(submit());

    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
    expect(errorOf(password())).toBe("Ingresa tu contraseña");
  });

  test("sin conexión avisa y permite enviar otra vez", async () => {
    mockLogin(() => HttpResponse.error());
    const { user } = await openLogin();
    await logIn(user);

    expect((await screen.findByRole("alert")).textContent).toBe(
      "No pudimos conectar con el servicio. Inténtalo de nuevo más tarde",
    );
    server.resetHandlers();
    await user.click(submit());
    await screen.findByRole("heading", { level: 1, name: "Pedidos" });
  });

  test("con el navegador desconectado avisa, en vez de quedarse esperando", async () => {
    const { user } = await openLogin();
    goOffline();
    await logIn(user);

    expect((await screen.findByRole("alert")).textContent).toBe(
      "No pudimos conectar con el servicio. Inténtalo de nuevo más tarde",
    );
    expect(submit().getAttribute("aria-disabled")).toBe("false");
  });

  test("si no se pudo comprobar la sesión, volver a la pestaña no borra lo escrito", async () => {
    server.use(http.get("/api/auth/me", () => HttpResponse.error()));
    const { user } = await openLogin();
    await user.type(email(), rosa.email);
    server.use(http.get("/api/auth/me", () => delay("infinite")));
    await returnToTab();

    expect(email().value).toBe(rosa.email);
    expect(document.activeElement).toBe(email());
  });

  test("un segundo envío mientras el primero sigue en curso no llega a la API", async () => {
    let respond = (): void => undefined;
    const pending = new Promise<void>((resolve) => {
      respond = resolve;
    });
    const login = mockLogin(async () => {
      await pending;
      return HttpResponse.json(rosa);
    });
    const { user } = await openLogin();
    await logIn(user);
    await waitFor(() => expect(login).toHaveBeenCalledTimes(1));

    expect(screen.getByRole("status").textContent).toBe("Ingresando…");
    expect(submit().getAttribute("aria-disabled")).toBe("true");
    expect(document.activeElement).toBe(submit());
    await user.click(submit());
    await user.type(password(), "{Enter}");
    respond();

    await screen.findByRole("heading", { level: 1, name: "Pedidos" });
    expect(login).toHaveBeenCalledTimes(1);
  });
});
