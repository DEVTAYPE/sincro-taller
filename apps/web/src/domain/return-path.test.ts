import { expect, test } from "vitest";
import { readReturnPath } from "./return-path";

test("conserva la ruta interna con sus parámetros", () => {
  expect(readReturnPath({ from: "/pedidos?status=READY&page=2" })).toBe("/pedidos?status=READY&page=2");
});

// "//otro.test" es una dirección externa: el navegador le agrega el protocolo.
test.each([[null], [undefined], ["/pedidos"], [{}], [{ from: 1 }], [{ from: "https://otro.test" }], [{ from: "//otro.test" }]])(
  "vuelve a los pedidos si el estado es %j",
  (state) => {
    expect(readReturnPath(state)).toBe("/pedidos");
  },
);
