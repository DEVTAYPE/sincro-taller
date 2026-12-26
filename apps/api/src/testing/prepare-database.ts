import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import type { TestProject } from "vitest/node";

declare module "vitest" {
  export interface ProvidedContext {
    testDatabaseUrl: string;
  }
}

const HELP = "Revisa apps/api/.env con la ayuda de .env.example.";

// Con una URL inválida devuelve undefined: el error de new URL() mostraría la contraseña.
function databaseName(url = ""): string | undefined {
  return URL.canParse(url) ? decodeURIComponent(new URL(url).pathname.slice(1)) : undefined;
}

// Las pruebas vacían las tablas: antes de conectarse hay que descartar la base de desarrollo.
function readTestDatabaseUrl({ DATABASE_URL, DATABASE_URL_TEST }: NodeJS.ProcessEnv): string {
  if (!DATABASE_URL_TEST) throw new Error(`Falta DATABASE_URL_TEST. ${HELP}`);

  const name = databaseName(DATABASE_URL_TEST);
  if (!name?.endsWith("_test")) {
    throw new Error(`DATABASE_URL_TEST debe apuntar a una base cuyo nombre termine en _test: las pruebas borran su contenido. ${HELP}`);
  }
  // Se comparan los nombres y no las URL completas: localhost y 127.0.0.1 son el mismo servidor.
  if (name === databaseName(DATABASE_URL)) {
    throw new Error(`DATABASE_URL_TEST y DATABASE_URL usan el mismo nombre de base: las pruebas borrarían tus datos. ${HELP}`);
  }
  return DATABASE_URL_TEST;
}

// Usa el mismo comando que la base de desarrollo. Prisma crea la base si no existe.
function migrate(url: string, directory: string): void {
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
  if (output.includes("P1001")) {
    throw new Error("PostgreSQL no responde y las pruebas lo necesitan. Levántalo con: docker compose up -d db");
  }
  throw new Error(`No se pudieron aplicar las migraciones en la base de pruebas.\n${output}`);
}

// Vitest la ejecuta una vez, antes de todos los archivos. Si falla, no corre ninguna prueba.
export default function prepareDatabase(project: TestProject): void {
  const directory = project.config.root;
  const envFile = join(directory, ".env");
  if (existsSync(envFile)) process.loadEnvFile(envFile);

  const url = readTestDatabaseUrl(process.env);
  migrate(url, directory);
  project.provide("testDatabaseUrl", url);
}
