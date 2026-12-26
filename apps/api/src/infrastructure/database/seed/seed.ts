import { hash } from "bcryptjs";
import { generateTrackingToken } from "../../../domain/tracking-token.ts";
import type { PrismaClient } from "../generated/client.ts";
import { exampleWorkshops } from "./example-workshops.ts";

const BCRYPT_COST = 10;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

// Prisma guarda en una columna DATE el día en UTC. Se parte del día local para que
// cargar la semilla de noche no adelante las fechas.
function dateInDays(days: number): Date {
  const today = new Date();
  return new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate() + days));
}

// Id fijo por posición: así la segunda ejecución reconoce lo que ya creó.
function orderId(position: number): string {
  return `00000000-0000-4000-9000-${String(position).padStart(12, "0")}`;
}

// Crea lo que falta y no toca lo que existe: repetirla no borra cambios de quien prueba.
export async function seedDatabase(prisma: PrismaClient): Promise<void> {
  let position = 0;

  for (const { orders, password, ...workshop } of exampleWorkshops) {
    const { id: userId } = await prisma.usuario.upsert({
      // Por id y no por correo: el correo puede cambiar, y crear de nuevo el mismo id fallaría.
      where: { id: workshop.id },
      update: {},
      create: { ...workshop, passwordHash: await hash(password, BCRYPT_COST) },
    });

    await prisma.pedido.createMany({
      data: orders.map((order) => {
        position += 1;
        return {
          id: orderId(position),
          usuarioId: userId,
          clienteNombre: order.customerName,
          clienteTelefono: order.customerPhone,
          prenda: order.garment,
          medidas: order.measurements,
          fechaEntrega: dateInDays(order.dueInDays),
          totalCentimos: order.totalCents,
          adelantoCentimos: order.depositCents,
          estado: order.status,
          tokenSeguimiento: generateTrackingToken(),
          notas: order.notes,
          // Escalonada: con la misma fecha, el orden de una lista sería arbitrario.
          creadoEn: new Date(Date.now() - position * MS_PER_DAY),
        };
      }),
      skipDuplicates: true,
    });
  }
}
