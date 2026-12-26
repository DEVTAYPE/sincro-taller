import type { UserRepository } from "../../application/ports/user-repository.ts";
import type { PrismaClient } from "./generated/client.ts";

export function createPrismaUserRepository(prisma: PrismaClient): UserRepository {
  return {
    findByEmail: (email) => prisma.user.findUnique({ where: { email } }),
    findById: (id) => prisma.user.findUnique({ where: { id } }),
  };
}
