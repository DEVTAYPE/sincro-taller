import { describe, expect, test } from "vitest";
import { readOrderQuery, toSearchParams } from "./order-query";

const read = (search: string) => readOrderQuery(new URLSearchParams(search));

describe("readOrderQuery", () => {
  test("lee los tres parámetros", () => {
    expect(read("status=READY&q=sal&page=2")).toEqual({ status: "READY", q: "sal", page: 2 });
  });

  test("sin parámetros usa los valores predeterminados", () => {
    expect(read("")).toEqual({ status: undefined, q: "", page: 1 });
  });

  test.each(["status=OTRO", "status=", "status=ready", "page=abc", "page=0", "page=-1", "page=1.5", "page="])(
    "con «%s» usa el valor predeterminado",
    (search) => {
      expect(read(search)).toEqual({ status: undefined, q: "", page: 1 });
    },
  );

  test("un parámetro inválido no afecta a los demás", () => {
    expect(read("status=OTRO&q=sal&page=3")).toEqual({ status: undefined, q: "sal", page: 3 });
    expect(read("status=READY&q=sal&page=abc")).toEqual({ status: "READY", q: "sal", page: 1 });
  });

  test("de un parámetro repetido usa el primero", () => {
    expect(read("status=READY&status=CUTTING&q=sal&q=luz&page=2&page=3")).toEqual({ status: "READY", q: "sal", page: 2 });
  });
});

describe("toSearchParams", () => {
  test("escribe los tres parámetros", () => {
    expect(toSearchParams({ status: "READY", q: "sal", page: 2 }).toString()).toBe("status=READY&q=sal&page=2");
  });

  test("omite los valores predeterminados", () => {
    expect(toSearchParams({ status: undefined, q: "", page: 1 }).toString()).toBe("");
    expect(toSearchParams({ status: "READY", q: "", page: 1 }).toString()).toBe("status=READY");
  });

  test("lo que escribe se vuelve a leer igual", () => {
    const query = { status: "CUTTING", q: "Muñoz & Peña", page: 4 } as const;
    expect(readOrderQuery(toSearchParams(query))).toEqual(query);
  });
});
