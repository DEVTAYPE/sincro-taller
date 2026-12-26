import { hash } from "bcryptjs";
import { generarTokenSeguimiento } from "../../../domain/tracking-token.ts";
import type { PrismaClient } from "../generated/client.ts";
import { talleresEjemplo } from "./example-workshops.ts";

const COSTO_BCRYPT = 10;
const MS_POR_DIA = 24 * 60 * 60 * 1000;

// Prisma guarda en una columna DATE el día en UTC. Se parte del día local para que
// cargar la semilla de noche no adelante las fechas.
function fechaEnDias(dias: number): Date {
  const hoy = new Date();
  return new Date(Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + dias));
}

// Id fijo por posición: así la segunda ejecución reconoce lo que ya creó.
function idPedido(numero: number): string {
  return `00000000-0000-4000-9000-${String(numero).padStart(12, "0")}`;
}

// Crea lo que falta y no toca lo que existe: repetirla no borra cambios de quien prueba.
export async function sembrar(prisma: PrismaClient): Promise<void> {
  let numero = 0;

  for (const { pedidos, password, ...taller } of talleresEjemplo) {
    const { id: usuarioId } = await prisma.usuario.upsert({
      // Por id y no por correo: el correo puede cambiar, y crear de nuevo el mismo id fallaría.
      where: { id: taller.id },
      update: {},
      create: { ...taller, passwordHash: await hash(password, COSTO_BCRYPT) },
    });

    await prisma.pedido.createMany({
      data: pedidos.map((pedido) => {
        numero += 1;
        return {
          id: idPedido(numero),
          usuarioId,
          clienteNombre: pedido.cliente,
          clienteTelefono: pedido.telefono,
          prenda: pedido.prenda,
          medidas: pedido.medidas,
          fechaEntrega: fechaEnDias(pedido.entregaEnDias),
          totalCentimos: pedido.total,
          adelantoCentimos: pedido.adelanto,
          estado: pedido.estado,
          tokenSeguimiento: generarTokenSeguimiento(),
          notas: pedido.notas,
          // Escalonada: con la misma fecha, el orden de una lista sería arbitrario.
          creadoEn: new Date(Date.now() - numero * MS_POR_DIA),
        };
      }),
      skipDuplicates: true,
    });
  }
}
