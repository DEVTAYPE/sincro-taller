import type { OrderStatus } from "@sincro/schemas";
import { generateTrackingToken } from "../domain/tracking-token.ts";
import type { Order, PrismaClient } from "../infrastructure/database/generated/client.ts";

// Directo en la base: por la API, un pedido siempre nace en PENDING. Lleva todos los datos
// opcionales, para que una prueba note si alguno se pierde o se muestra a quien no debe verlo.
export function insertOrder(prisma: PrismaClient, { userId, status = "PENDING" }: { userId: string; status?: OrderStatus }): Promise<Order> {
  return prisma.order.create({
    data: {
      userId,
      status,
      customerName: "Lucía Fernández",
      customerPhone: "900000004",
      garment: "Vestido de novia",
      measurements: { bust: 88, waist: 68.5 },
      dueDate: new Date("2026-12-25"),
      totalCents: 35000,
      depositCents: 10000,
      trackingToken: generateTrackingToken(),
      notes: "Traerá los zapatos a la primera prueba.",
    },
  });
}
