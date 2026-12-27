import { expect, test } from "vitest";
import { readNotice } from "./notice";

test("lee el aviso que acompaña a la dirección", () => {
  expect(readNotice({ from: "/pedidos", notice: "Pedido creado" })).toBe("Pedido creado");
});

test.each([[null], [undefined], ["Pedido creado"], [{}], [{ from: "/pedidos" }], [{ notice: 1 }]])(
  "no hay aviso si el estado es %j",
  (state) => {
    expect(readNotice(state)).toBeNull();
  },
);
