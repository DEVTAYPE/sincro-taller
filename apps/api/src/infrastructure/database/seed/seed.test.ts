import { readFileSync } from "node:fs";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { crearAppConBase } from "../../../testing/create-app-with-database.ts";
import { EstadoPedido } from "../generated/enums.ts";
import { sembrar } from "./seed.ts";

// Se leen de .env.example y no de example-workshops.ts: así la prueba falla si la documentación queda vieja.
function credencialesDocumentadas(): { email: string; password: string }[] {
  const texto = readFileSync(new URL("../../../../.env.example", import.meta.url), "utf8");
  return [...texto.matchAll(/^#\s+(\S+@\S+)\s+\/\s+(\S+)$/gm)].map(([, email = "", password = ""]) => ({ email, password }));
}

describe("semilla", () => {
  const { app, prisma, vaciarTablas } = crearAppConBase();

  beforeEach(async () => {
    await sembrar(prisma);
  });

  // Todas las columnas: detecta cualquier cambio, no solo filas de más.
  async function leerTodo() {
    return {
      talleres: await prisma.usuario.findMany({ orderBy: { id: "asc" } }),
      pedidos: await prisma.pedido.findMany({ orderBy: { id: "asc" } }),
    };
  }

  async function leerTokens(): Promise<string[]> {
    const pedidos = await prisma.pedido.findMany({ select: { tokenSeguimiento: true } });
    return pedidos.map(({ tokenSeguimiento }) => tokenSeguimiento);
  }

  it("crea 2 talleres y 25 pedidos: 5 por estado y los cinco estados en cada taller", async () => {
    const { talleres, pedidos } = await leerTodo();

    expect(talleres).toHaveLength(2);
    expect(pedidos).toHaveLength(25);
    for (const estado of Object.values(EstadoPedido)) {
      const delEstado = pedidos.filter((pedido) => pedido.estado === estado);
      expect(delEstado, estado).toHaveLength(5);
      expect(new Set(delEstado.map(({ usuarioId }) => usuarioId)).size, estado).toBe(2);
    }
  });

  it("los importes son enteros en céntimos y ningún adelanto supera el total", async () => {
    const { pedidos } = await leerTodo();

    for (const { clienteNombre, totalCentimos, adelantoCentimos } of pedidos) {
      expect(Number.isInteger(totalCentimos) && Number.isInteger(adelantoCentimos), clienteNombre).toBe(true);
      expect(adelantoCentimos, clienteNombre).toBeGreaterThanOrEqual(0);
      expect(adelantoCentimos, clienteNombre).toBeLessThanOrEqual(totalCentimos);
    }
  });

  it("repetirla no duplica ni cambia nada, tampoco un pedido modificado", async () => {
    const pedido = await prisma.pedido.findFirstOrThrow({ where: { estado: "PENDIENTE" } });
    await prisma.pedido.update({ where: { id: pedido.id }, data: { estado: "EN_CORTE" } });
    const antes = await leerTodo();

    await sembrar(prisma);

    expect(await leerTodo()).toEqual(antes);
  });

  it("repetirla reconoce a un taller que cambió de correo", async () => {
    await prisma.usuario.update({ where: { email: "rosa@taller.test" }, data: { email: "rosa.nueva@taller.test" } });
    const antes = await leerTodo();

    await sembrar(prisma);

    expect(await leerTodo()).toEqual(antes);
  });

  it("los tokens de seguimiento son distintos entre sí y en cada base nueva", async () => {
    const primeros = await leerTokens();
    await vaciarTablas();
    await sembrar(prisma);
    const segundos = await leerTokens();

    // 50 valores únicos: ninguno se repite dentro de una carga ni entre las dos.
    expect(new Set([...primeros, ...segundos]).size).toBe(50);
  });

  it("las credenciales documentadas en .env.example inician sesión", async () => {
    const credenciales = credencialesDocumentadas();
    expect(credenciales).toHaveLength(2);

    for (const datos of credenciales) {
      const respuesta = await request(app).post("/api/auth/login").send(datos);

      expect(respuesta.status, datos.email).toBe(200);
      expect(respuesta.body.email).toBe(datos.email);
    }
  });
});
