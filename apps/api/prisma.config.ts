import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

// Prisma 7 no carga el .env por su cuenta. Las variables ya definidas tienen prioridad.
if (existsSync(".env")) process.loadEnvFile(".env");

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  // Puede quedar vacía: "prisma generate" no se conecta y debe funcionar sin .env.
  datasource: { url: process.env.DATABASE_URL ?? "" },
});
