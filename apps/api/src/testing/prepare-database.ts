import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import type { TestProject } from "vitest/node";

declare module "vitest" {
  export interface ProvidedContext {
    urlBaseDePruebas: string;
  }
}

const AYUDA = "Revisa apps/api/.env con la ayuda de .env.example.";

// Con una URL inválida devuelve undefined: el error de new URL() mostraría la contraseña.
function nombreDeLaBase(url = ""): string | undefined {
  return URL.canParse(url) ? decodeURIComponent(new URL(url).pathname.slice(1)) : undefined;
}

// Las pruebas vacían las tablas: antes de conectarse hay que descartar la base de desarrollo.
function leerUrlDePruebas({ DATABASE_URL, DATABASE_URL_TEST }: NodeJS.ProcessEnv): string {
  if (!DATABASE_URL_TEST) throw new Error(`Falta DATABASE_URL_TEST. ${AYUDA}`);

  const nombre = nombreDeLaBase(DATABASE_URL_TEST);
  if (!nombre?.endsWith("_test")) {
    throw new Error(`DATABASE_URL_TEST debe apuntar a una base cuyo nombre termine en _test: las pruebas borran su contenido. ${AYUDA}`);
  }
  // Se comparan los nombres y no las URL completas: localhost y 127.0.0.1 son el mismo servidor.
  if (nombre === nombreDeLaBase(DATABASE_URL)) {
    throw new Error(`DATABASE_URL_TEST y DATABASE_URL usan el mismo nombre de base: las pruebas borrarían tus datos. ${AYUDA}`);
  }
  return DATABASE_URL_TEST;
}

// Usa el mismo comando que la base de desarrollo. Prisma crea la base si no existe.
function migrar(url: string, carpeta: string): void {
  const { status, stdout, stderr } = spawnSync("npm run db:migrate", {
    cwd: carpeta,
    // prisma.config.ts respeta las variables ya definidas: esta gana a la del .env.
    env: { ...process.env, DATABASE_URL: url },
    encoding: "utf8",
    // En Windows, npm es un .cmd y solo se ejecuta a través de la consola.
    shell: true,
  });
  if (status === 0) return;

  const salida = `${stdout}${stderr}`;
  // P1001: Prisma no pudo llegar al servidor.
  if (salida.includes("P1001")) {
    throw new Error("PostgreSQL no responde y las pruebas lo necesitan. Levántalo con: docker compose up -d db");
  }
  throw new Error(`No se pudieron aplicar las migraciones en la base de pruebas.\n${salida}`);
}

// Vitest la ejecuta una vez, antes de todos los archivos. Si falla, no corre ninguna prueba.
export default function prepararBase(proyecto: TestProject): void {
  const carpeta = proyecto.config.root;
  const archivoEnv = join(carpeta, ".env");
  if (existsSync(archivoEnv)) process.loadEnvFile(archivoEnv);

  const url = leerUrlDePruebas(process.env);
  migrar(url, carpeta);
  proyecto.provide("urlBaseDePruebas", url);
}
