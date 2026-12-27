import { spawnSync } from "node:child_process";

export const POSTGRES_DOWN = "PostgreSQL no responde y las pruebas lo necesitan. Levántalo con: docker compose up -d db";

// Usa el mismo comando que la base de desarrollo. Prisma crea la base si no existe.
export function migrateDatabase(url: string, directory: string): void {
  const { status, stdout, stderr } = spawnSync("npm run db:migrate", {
    cwd: directory,
    // prisma.config.ts respeta las variables ya definidas: esta gana a la del .env.
    env: { ...process.env, DATABASE_URL: url },
    encoding: "utf8",
    // En Windows, npm es un .cmd y solo se ejecuta a través de la consola.
    shell: true,
  });
  if (status === 0) return;

  const output = `${stdout}${stderr}`;
  // P1001: Prisma no pudo llegar al servidor.
  if (output.includes("P1001")) throw new Error(POSTGRES_DOWN);
  throw new Error(`No se pudieron aplicar las migraciones en la base de pruebas.\n${output}`);
}
