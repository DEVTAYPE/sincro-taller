import { existsSync } from "node:fs";
import { join } from "node:path";
import type { TestProject } from "vitest/node";
import { migrateDatabase } from "./migrate-database.ts";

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

// Vitest la ejecuta una vez, antes de todos los archivos. Si falla, no corre ninguna prueba.
export default function prepareDatabase(project: TestProject): void {
  const directory = project.config.root;
  const envFile = join(directory, ".env");
  if (existsSync(envFile)) process.loadEnvFile(envFile);

  const url = readTestDatabaseUrl(process.env);
  migrateDatabase(url, directory);
  project.provide("testDatabaseUrl", url);
}
