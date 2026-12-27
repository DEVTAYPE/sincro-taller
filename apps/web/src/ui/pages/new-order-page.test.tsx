import { act, screen, waitFor, within } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { beforeEach, describe, expect, onTestFinished, test, vi } from "vitest";
import { buildOrder } from "../../testing/build-order";
import { errorOf } from "../../testing/error-of";
import { currentUrl, reloadApp, renderApp } from "../../testing/render-app";
import { errorResponse, rosa, server, setOrders, setSession } from "../../testing/server";

const INVALID_DATA = "Revisa los datos ingresados";
const UNEXPECTED = "Ocurrió un error inesperado. Inténtalo de nuevo";
const UNCONFIRMED = "No pudimos confirmar si el pedido se creó. Búscalo en tus pedidos antes de guardar otra vez";
const NO_BALANCE = "Saldo: se calcula con el total y el adelanto";

// Todos los campos, en el orden de la pantalla.
const LABELS = [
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

// Un pedido válido, tal como lo escribe el taller.
const COMPLETE: Record<string, string> = {
  Cliente: "Lucía Fernández",
  Teléfono: "900000004",
  Prenda: "Vestido de novia",
  "Fecha de entrega": "2026-12-25",
  Busto: "88",
  Cintura: "68.5",
  "Total en soles": "350.5",
  "Adelanto en soles": "100",
  "Notas (opcional)": "Traerá los zapatos a la primera prueba.",
};

const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label);
const submit = () => screen.getByRole("button", { name: "Crear pedido" });
const cancel = () => screen.getByRole("link", { name: "Cancelar" });
const balance = () => screen.getByText(/^Saldo/).textContent;
const findTitle = (name: string) => screen.findByRole("heading", { level: 1, name });
const findOrderPage = () => findTitle("Pedido");

// Un dato de cada campo junto a su etiqueta, sin los campos que no lo tienen.
function readFields(read: (field: HTMLInputElement) => string | null): Record<string, string> {
  const found: Record<string, string> = {};
  for (const label of LABELS) {
    const value = read(field(label));
    if (value) found[label] = value;
  }
  return found;
}

const written = () => readFields((input) => input.value);
const errors = () => readFields(errorOf);

// Pega cada texto: letra por letra tardaría mucho más. La escritura la cubre la prueba del teclado.
async function fill(user: UserEvent, values: Record<string, string>): Promise<void> {
  for (const [label, value] of Object.entries(values)) {
    await user.clear(field(label));
    await user.paste(value);
  }
}

async function openForm() {
  const app = renderApp("/pedidos/nuevo");
  await findTitle("Nuevo pedido");
  return app;
}

// Desde el listado que se está viendo.
async function openFormFromList(user: UserEvent): Promise<void> {
  await user.click(await screen.findByRole("link", { name: "Nuevo pedido" }));
  await findTitle("Nuevo pedido");
}

// Espera el mensaje de la región que anuncian los lectores de pantalla.
async function findStatus(message: string): Promise<void> {
  await waitFor(() => expect(screen.getByRole("status").textContent).toBe(message));
}

// Anota lo que recibe la API al crear. Responde con cada respuesta indicada, en orden, y después
// como siempre.
function mockCreations(...responses: (() => Response)[]): unknown[] {
  const bodies: unknown[] = [];
  server.use(
    http.post("/api/orders", async ({ request }) => {
      // Una copia: el cuerpo se lee una sola vez, y también lo necesita la respuesta habitual.
      bodies.push(await request.clone().json());
      return responses.shift()?.();
    }),
  );
  return bodies;
}

// Retiene las respuestas de la API, al crear o al listar, hasta llamar a la función que devuelve.
function hold(method: "get" | "post"): () => void {
  let release = (): void => undefined;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  // Al no devolver nada, MSW sigue con la respuesta habitual.
  server.use(http[method]("/api/orders", () => pending));
  return release;
}

beforeEach(() => setSession(rosa));

describe("validación con el esquema compartido", () => {
  test("vacío, avisa en cada campo obligatorio sin llamar a la API", async () => {
    const creations = mockCreations();
    const { user } = await openForm();
    await user.click(submit());

    expect(errors()).toEqual({
      Cliente: "Ingresa el nombre del cliente",
      Teléfono: "Ingresa el teléfono del cliente",
      Prenda: "Ingresa la prenda",
      "Fecha de entrega": "Ingresa la fecha de entrega",
      "Total en soles": "Ingresa el total",
      "Adelanto en soles": "Ingresa el adelanto. Si no hubo, escribe 0",
    });
    // La red es falsa y responde en memoria: en este tiempo, la petición ya habría llegado.
    await act(() => delay(50));
    expect(creations).toEqual([]);
  });

  test.each(["301", "abc"])("con «%s» en el busto, avisa solo en él", async (text) => {
    const { user } = await openForm();
    await fill(user, { ...COMPLETE, Busto: text });
    await user.click(submit());

    expect(errors()).toEqual({ Busto: "Ingresa una medida entre 1 y 300 cm" });
    expect(field("Busto").value).toBe(text);
  });

  test("un adelanto mayor que el total se avisa junto con los demás errores", async () => {
    const { user } = await openForm();
    await fill(user, { ...COMPLETE, Cliente: "", "Total en soles": "100", "Adelanto en soles": "200" });
    await user.click(submit());

    expect(errors()).toEqual({
      Cliente: "Ingresa el nombre del cliente",
      "Adelanto en soles": "El adelanto no puede superar el total",
    });
  });

  test("al corregir y enviar, los mensajes desaparecen y la petición se envía", async () => {
    hold("post");
    const creations = mockCreations();
    const { user } = await openForm();
    await user.click(submit());
    await fill(user, COMPLETE);
    await user.click(submit());

    await waitFor(() => expect(creations).toHaveLength(1));
    expect(errors()).toEqual({});
  });
});

describe("errores 400 de la API", () => {
  test.each([
    ["Teléfono", "customerPhone", "Ingresa un teléfono válido"],
    ["Busto", "measurements.bust", "Ingresa una medida entre 1 y 300 cm"],
  ])("el de %s aparece en su campo, sin aviso general, y lo escrito se conserva", async (label, path, message) => {
    mockCreations(() => errorResponse(400, INVALID_DATA, { [path]: message }));
    const { user } = await openForm();
    await fill(user, COMPLETE);
    await user.click(submit());

    await waitFor(() => expect(errors()).toEqual({ [label]: message }));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(written()).toEqual(COMPLETE);
  });

  test.each([
    ["sin errores por campo", {}],
    ["con un campo que el formulario no tiene", { measurements: "Revisa las medidas" }],
  ])("%s, el mensaje general se muestra como aviso", async (_case, fieldErrors) => {
    mockCreations(() => errorResponse(400, INVALID_DATA, fieldErrors));
    const { user } = await openForm();
    await fill(user, COMPLETE);
    await user.click(submit());

    expect((await screen.findByRole("alert")).textContent).toBe(INVALID_DATA);
    expect(errors()).toEqual({});
    expect(written()).toEqual(COMPLETE);
  });

  // El punto 2 del núcleo: quien usa el formulario no puede distinguir de dónde viene el error.
  test.each([
    ["Teléfono", "customerPhone", "123", "Ingresa un teléfono válido"],
    ["Busto", "measurements.bust", "301", "Ingresa una medida entre 1 y 300 cm"],
    ["Adelanto en soles", "deposit", "351", "El adelanto no puede superar el total"],
  ])("el error de %s es idéntico si lo detecta el formulario o la API", async (label, path, invalid, message) => {
    const perceive = () => ({
      message: errorOf(field(label)),
      hasFocus: document.activeElement === field(label),
      // Todo el campo: la etiqueta, el mensaje y los atributos que los asocian.
      markup: field(label).parentElement?.outerHTML,
      allErrors: errors(),
      notice: screen.queryByRole("alert"),
    });
    const creations = mockCreations(() => errorResponse(400, INVALID_DATA, { [path]: message }));
    const { user } = await openForm();

    await fill(user, { ...COMPLETE, [label]: invalid });
    await user.click(submit());
    const fromForm = perceive();
    expect(creations).toHaveLength(0);
    expect(fromForm).toMatchObject({ message, hasFocus: true, allErrors: { [label]: message }, notice: null });

    // Ahora el formulario acepta el dato, y es la API quien lo rechaza.
    await fill(user, { [label]: COMPLETE[label] ?? "" });
    await user.click(submit());
    await waitFor(() => expect(errorOf(field(label))).toBe(message));
    expect(creations).toHaveLength(1);
    expect(perceive()).toEqual(fromForm);
  });
});

describe("foco en el primer campo con error", () => {
  test("si lo detecta el formulario", async () => {
    const { user } = await openForm();
    await fill(user, { ...COMPLETE, Prenda: "", "Total en soles": "0" });
    await user.click(submit());

    expect(document.activeElement).toBe(field("Prenda"));
  });

  test("si lo devuelve la API, en el orden de la pantalla y no en el de la respuesta", async () => {
    mockCreations(() =>
      errorResponse(400, INVALID_DATA, {
        deposit: "El adelanto no puede superar el total",
        customerPhone: "Ingresa un teléfono válido",
      }),
    );
    const { user } = await openForm();
    await fill(user, COMPLETE);
    await user.click(submit());

    await waitFor(() => expect(document.activeElement).toBe(field("Teléfono")));
    expect(Object.keys(errors())).toEqual(["Teléfono", "Adelanto en soles"]);
  });
});

describe("creación", () => {
  test("un pedido completo llega a la API con las medidas como números y los importes como texto", async () => {
    const creations = mockCreations();
    const { user } = await openForm();
    await fill(user, COMPLETE);
    await user.click(submit());

    await findOrderPage();
    expect(creations).toEqual([
      {
        customerName: "Lucía Fernández",
        customerPhone: "900000004",
        garment: "Vestido de novia",
        measurements: { bust: 88, waist: 68.5 },
        dueDate: "2026-12-25",
        total: "350.5",
        deposit: "100",
        notes: "Traerá los zapatos a la primera prueba.",
      },
    ]);
  });

  test("las medidas y las notas pueden quedar vacías", async () => {
    const creations = mockCreations();
    const { user } = await openForm();
    await fill(user, { ...COMPLETE, Busto: "", Cintura: "", "Notas (opcional)": "" });
    await user.click(submit());

    await findOrderPage();
    expect(creations).toEqual([expect.objectContaining({ measurements: {}, notes: null })]);
  });

  test("se completa y se envía solo con el teclado, en el orden de la pantalla", async () => {
    const creations = mockCreations();
    const { user } = await openForm();
    for (const label of LABELS) {
      await user.tab();
      expect(document.activeElement).toBe(field(label));
      const value = COMPLETE[label];
      if (value) await user.keyboard(value);
    }
    await user.tab();
    expect(document.activeElement).toBe(submit());

    await user.tab({ shift: true });
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(field("Adelanto en soles"));
    await user.keyboard("{Enter}");

    await findOrderPage();
    expect(creations).toEqual([expect.objectContaining({ customerName: "Lucía Fernández", dueDate: "2026-12-25" })]);
  });

  test("Enter dentro de las notas agrega una línea y no envía el formulario", async () => {
    const { user } = await openForm();
    await user.type(field("Notas (opcional)"), "Tela azul{Enter}Sin mangas");

    expect(field("Notas (opcional)").value).toBe("Tela azul\nSin mangas");
    // Un envío, vacío como está el resto, habría llenado los campos de errores.
    expect(errors()).toEqual({});
  });

  test("las medidas forman un grupo con nombre", async () => {
    await openForm();
    const group = screen.getByRole("group", { name: "Medidas en centímetros (opcional)" });

    expect(within(group).getAllByRole("textbox")).toHaveLength(9);
  });
});

describe("saldo", () => {
  test("cambia mientras se escribe", async () => {
    const { user } = await openForm();
    expect(balance()).toBe(NO_BALANCE);
    await user.type(field("Total en soles"), "350");
    expect(balance()).toBe(NO_BALANCE);
    await user.type(field("Adelanto en soles"), "100");
    expect(balance()).toBe("Saldo: S/\u00a0250.00");
    await user.type(field("Adelanto en soles"), ".50");
    expect(balance()).toBe("Saldo: S/\u00a0249.50");
  });

  test.each([
    ["falta el adelanto", { "Adelanto en soles": "" }],
    ["el total es inválido", { "Total en soles": "12.345" }],
    ["el adelanto supera el total", { "Adelanto en soles": "351" }],
  ])("desaparece si %s", async (_case, change) => {
    const { user } = await openForm();
    await fill(user, { "Total en soles": "350", "Adelanto en soles": "0" });
    expect(balance()).toBe("Saldo: S/\u00a0350.00");
    await fill(user, change);

    expect(balance()).toBe(NO_BALANCE);
  });
});

describe("fallos al guardar", () => {
  test("un 500 de la API avisa, conserva todo lo escrito y permite enviar otra vez", async () => {
    const creations = mockCreations(() => errorResponse(500, UNEXPECTED));
    const { user } = await openForm();
    await fill(user, COMPLETE);
    await user.click(submit());

    // Sin ningún enlace: la API respondió, así que el pedido no se creó.
    expect((await screen.findByRole("alert")).textContent).toBe(UNEXPECTED);
    expect(written()).toEqual(COMPLETE);
    expect(document.activeElement).toBe(submit());
    await user.click(submit());

    await findOrderPage();
    expect(creations).toHaveLength(2);
    expect(creations[1]).toEqual(creations[0]);
  });

  test("al enviar con Enter desde un campo de arriba, la vista va hasta el aviso y el foco no se mueve", async () => {
    const scrollIntoView = vi.spyOn(Element.prototype, "scrollIntoView");
    onTestFinished(() => scrollIntoView.mockRestore());
    mockCreations(() => errorResponse(500, UNEXPECTED));
    const { user } = await openForm();
    await fill(user, COMPLETE);
    await user.type(field("Cliente"), "{Enter}");

    const notice = await screen.findByRole("alert");
    expect(scrollIntoView).toHaveBeenCalledOnce();
    expect(scrollIntoView.mock.contexts[0]).toBe(notice);
    expect(document.activeElement).toBe(field("Cliente"));
  });

  test("el aviso desaparece si el siguiente envío tiene un campo inválido", async () => {
    mockCreations(() => errorResponse(500, UNEXPECTED));
    const { user } = await openForm();
    await fill(user, COMPLETE);
    await user.click(submit());
    await screen.findByRole("alert");
    await fill(user, { Prenda: "" });
    await user.click(submit());

    expect(screen.queryByRole("alert")).toBeNull();
    expect(errors()).toEqual({ Prenda: "Ingresa la prenda" });
  });

  test.each([
    ["se corta la conexión", () => HttpResponse.error()],
    ["contesta un proxy y no la API", () => new HttpResponse(null, { status: 502 })],
    ["la respuesta llega a medias", () => new HttpResponse('{"id": "0000', { status: 201 })],
  ])("si %s, avisa que el pedido pudo crearse y ofrece buscarlo", async (_case, respond) => {
    mockCreations(respond);
    const { user } = await openForm();
    await fill(user, COMPLETE);
    await user.click(submit());

    const notice = within(await screen.findByRole("alert"));
    expect(notice.getByText(UNCONFIRMED)).toBeTruthy();
    const search = notice.getByRole<HTMLAnchorElement>("link", { name: "Buscar el pedido en otra pestaña" });
    expect(search.pathname).toBe("/pedidos");
    expect(Object.fromEntries(new URL(search.href).searchParams)).toEqual({ q: "Lucía Fernández" });
    expect(search.target).toBe("_blank");
    expect(written()).toEqual(COMPLETE);

    await user.click(submit());
    await findOrderPage();
  });

  test("el enlace busca al cliente que se envió, aunque después se cambie el campo", async () => {
    mockCreations(() => HttpResponse.error());
    const { user } = await openForm();
    await fill(user, COMPLETE);
    await user.click(submit());
    await screen.findByRole("alert");
    await fill(user, { Cliente: "Marta Quispe" });

    const search = screen.getByRole<HTMLAnchorElement>("link", { name: "Buscar el pedido en otra pestaña" });
    expect(new URL(search.href).searchParams.get("q")).toBe("Lucía Fernández");
  });

  test("con la sesión vencida no sale del formulario, y después de iniciarla en otra pestaña guarda lo escrito", async () => {
    const creations = mockCreations();
    const { user } = await openForm();
    await fill(user, COMPLETE);
    setSession(null);
    await user.click(submit());

    const notice = within(await screen.findByRole("alert"));
    expect(notice.getByText("Debes iniciar sesión")).toBeTruthy();
    const logInLink = notice.getByRole<HTMLAnchorElement>("link", { name: "Iniciar sesión en otra pestaña" });
    expect(logInLink.pathname).toBe("/login");
    expect(logInLink.target).toBe("_blank");
    expect(currentUrl()).toBe("/pedidos/nuevo");
    expect(written()).toEqual(COMPLETE);

    // Las dos pestañas comparten la cookie.
    setSession(rosa);
    await user.click(submit());
    await findOrderPage();
    expect(creations[1]).toEqual(creations[0]);
  });
});

describe("un solo envío a la vez", () => {
  test.each<[string, (user: UserEvent) => Promise<void> | void]>([
    ["con doble clic", (user) => user.dblClick(submit())],
    ["con Enter repetido", (user) => user.type(field("Adelanto en soles"), "{Enter}{Enter}")],
    // React no llega a actualizar la pantalla entre uno y otro.
    [
      "en el mismo instante",
      () => {
        const { form } = field("Cliente");
        act(() => {
          form?.requestSubmit();
          form?.requestSubmit();
        });
      },
    ],
  ])("un envío repetido %s llega una sola vez a la API", async (_case, submitTwice) => {
    const release = hold("post");
    const creations = mockCreations();
    const { user } = await openForm();
    await fill(user, COMPLETE);
    await submitTwice(user);

    await findStatus("Guardando…");
    expect(submit().getAttribute("aria-disabled")).toBe("true");
    release();
    await findOrderPage();
    expect(creations).toHaveLength(1);
  });

  test("mientras guarda, el botón conserva el foco", async () => {
    hold("post");
    const { user } = await openForm();
    await fill(user, COMPLETE);
    await user.click(submit());

    await findStatus("Guardando…");
    expect(document.activeElement).toBe(submit());
  });
});

describe("después de guardar", () => {
  test("muestra la ficha del pedido creado, con el foco en el título y un aviso anunciado", async () => {
    const created = buildOrder();
    mockCreations(() => HttpResponse.json(created, { status: 201 }));
    const { user } = await openForm();
    const regions = [...document.querySelectorAll("[aria-live=polite]")];
    await fill(user, COMPLETE);
    await user.click(submit());

    const title = await findOrderPage();
    expect(currentUrl()).toBe(`/pedidos/${created.id}`);
    expect(document.activeElement).toBe(title);
    // La región ya existía: si apareciera con su texto, un lector de pantalla podría no leerlo.
    expect(regions).toContain(screen.getByText("Pedido creado").parentElement);
  });

  test("«Atrás» lleva al listado y no al formulario, y el aviso no se repite con «Adelante»", async () => {
    const { user } = renderApp("/pedidos");
    await openFormFromList(user);
    await fill(user, COMPLETE);
    await user.click(submit());
    await screen.findByText("Pedido creado");

    act(() => window.history.back());
    await findTitle("Pedidos");
    expect(currentUrl()).toBe("/pedidos");
    expect(screen.queryByText("Pedido creado")).toBeNull();

    act(() => window.history.forward());
    await findOrderPage();
    expect(screen.queryByText("Pedido creado")).toBeNull();
  });

  test("al recargar, la ficha sigue ahí y el aviso no", async () => {
    const { user } = await openForm();
    await fill(user, COMPLETE);
    await user.click(submit());
    await screen.findByText("Pedido creado");
    const url = currentUrl();
    reloadApp();

    await findOrderPage();
    expect(currentUrl()).toBe(url);
    expect(screen.queryByText("Pedido creado")).toBeNull();
  });

  test("el listado muestra el pedido nuevo, y en ningún momento los datos anteriores", async () => {
    setOrders(rosa, [buildOrder({ customerName: "Marta Quispe" })]);
    const { user } = renderApp("/pedidos");
    await screen.findByText("Marta Quispe");
    await openFormFromList(user);
    await fill(user, COMPLETE);
    await user.click(submit());
    await findOrderPage();

    // Con la respuesta retenida, lo que se vea solo puede venir de la memoria.
    const release = hold("get");
    act(() => window.history.back());
    await findStatus("Cargando pedidos…");
    expect(screen.queryByText("Marta Quispe")).toBeNull();
    release();
    await findStatus("2 pedidos, página 1 de 1");
    expect(screen.getByText("Lucía Fernández")).toBeTruthy();
  });
});

describe("salida sin guardar", () => {
  test("«Cancelar» vuelve al listado con sus filtros, sin crear nada", async () => {
    const creations = mockCreations();
    const { user } = renderApp("/pedidos?status=READY&page=2");
    await openFormFromList(user);
    await fill(user, COMPLETE);
    await user.click(cancel());

    await findTitle("Pedidos");
    expect(currentUrl()).toBe("/pedidos?status=READY&page=2");
    expect(creations).toEqual([]);
  });

  // La petición ya salió y no se detiene: el listado no puede ocultar que el pedido se guardó, tanto
  // si ya había respondido como si aún se espera su respuesta.
  test.each([
    ["ya mostraba sus datos", "Aún no hay pedidos"],
    ["todavía cargaba", "Cargando pedidos…"],
  ])("«Cancelar» durante el envío no lleva a la ficha, y el listado que %s muestra el pedido guardado", async (_case, status) => {
    const releaseCreation = hold("post");
    const releaseList = status === "Cargando pedidos…" ? hold("get") : undefined;
    const { user } = await openForm();
    await fill(user, COMPLETE);
    await user.click(submit());
    await user.click(cancel());
    await findStatus(status);

    releaseCreation();
    await act(() => delay(50));
    releaseList?.();
    await findStatus("1 pedido, página 1 de 1");
    expect(currentUrl()).toBe("/pedidos");
  });
});
