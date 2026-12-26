import { measurementsSchema } from "@sincro/schemas";
import type { OrderRepository } from "../../application/ports/order-repository.ts";
import type { Order, OrderDetails } from "../../domain/order.ts";
import type { Order as OrderRow, PrismaClient } from "./generated/client.ts";

// Prisma representa una columna DATE con un Date a medianoche UTC. Las dos conversiones usan
// UTC: con la hora local, la fecha se movería de día según el servidor.
function toOrder(row: OrderRow): Order {
  return {
    id: row.id,
    customerName: row.customerName,
    customerPhone: row.customerPhone,
    garment: row.garment,
    // La columna es JSON sin tipo: el esquema lo comprueba en vez de darlo por bueno.
    measurements: measurementsSchema.parse(row.measurements),
    dueDate: row.dueDate.toISOString().slice(0, 10),
    totalCents: row.totalCents,
    depositCents: row.depositCents,
    status: row.status,
    trackingToken: row.trackingToken,
    notes: row.notes,
  };
}

function toColumns({ dueDate, ...details }: OrderDetails) {
  return { ...details, dueDate: new Date(dueDate) };
}

// Prisma no escapa los comodines de LIKE: sin esto, buscar "%" traería todos los pedidos.
function escapeWildcards(text: string): string {
  return text.replace(/[\\%_]/g, "\\$&");
}

export function createPrismaOrderRepository(prisma: PrismaClient): OrderRepository {
  return {
    list: async ({ userId, status, q, skip, take }) => {
      const where = { userId, status, customerName: { contains: escapeWildcards(q), mode: "insensitive" } } as const;
      const [rows, total] = await Promise.all([
        // El id desempata: con la misma fecha, un pedido podría repetirse u omitirse entre páginas.
        prisma.order.findMany({ where, orderBy: [{ dueDate: "asc" }, { id: "asc" }], skip, take }),
        prisma.order.count({ where }),
      ]);
      return { orders: rows.map(toOrder), total };
    },
    findById: async ({ userId, id }) => {
      const row = await prisma.order.findFirst({ where: { id, userId } });
      return row && toOrder(row);
    },
    create: async ({ userId, trackingToken, details }) =>
      toOrder(await prisma.order.create({ data: { ...toColumns(details), userId, trackingToken } })),
    // Las variantes "Many" filtran por taller en la misma sentencia y no lanzan un error si no
    // hay pedido: devuelven una lista vacía.
    update: async ({ userId, id, details }) => {
      const [row] = await prisma.order.updateManyAndReturn({ where: { id, userId }, data: toColumns(details) });
      return row ? toOrder(row) : null;
    },
    delete: async ({ userId, id }) => {
      const { count } = await prisma.order.deleteMany({ where: { id, userId } });
      return count > 0;
    },
    // Es un solo UPDATE: si dos coinciden, PostgreSQL hace esperar al segundo y vuelve a evaluar
    // su condición, que ya no se cumple.
    advanceStatus: async ({ userId, id, from, to }) => {
      const [row] = await prisma.order.updateManyAndReturn({ where: { id, userId, status: from }, data: { status: to } });
      return row ? toOrder(row) : null;
    },
    findByTrackingToken: async (trackingToken) => {
      const row = await prisma.order.findUnique({ where: { trackingToken } });
      return row && toOrder(row);
    },
  };
}
