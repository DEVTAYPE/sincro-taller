import pg from "pg";
import { createConnection } from "../infrastructure/database/connection.ts";
import { seedDatabase } from "../infrastructure/database/seed/seed.ts";
import { migrateDatabase, POSTGRES_DOWN } from "./migrate-database.ts";

const SUFFIX = "_e2e";
// PostgreSQL recorta los nombres más largos.
const MAX_NAME_BYTES = 63;
const TIMEOUT_MS = 5_000;

interface E2eDatabase {
  name: string;
  url: string;
  // "postgres" existe en todo servidor. Hace falta otra base: ninguna puede borrarse desde sí misma.
  adminUrl: string;
}

function withDatabase(url: string, name: string): string {
  const result = new URL(url);
  result.pathname = `/${encodeURIComponent(name)}`;
  return result.href;
}

// El nombre sale del de desarrollo, y con el sufijo nunca es igual: no hay una variable que se pueda escribir mal.
// Los errores no muestran la dirección, que lleva la contraseña.
function deriveE2eDatabase(developmentUrl = ""): E2eDatabase {
  const developmentName = URL.canParse(developmentUrl) ? decodeURIComponent(new URL(developmentUrl).pathname.slice(1)) : "";
  if (!developmentName) {
    throw new Error("Falta DATABASE_URL, o no es una dirección con el nombre de la base. Revisa apps/api/.env con la ayuda de .env.example.");
  }

  const name = `${developmentName}${SUFFIX}`;
  // Recortado, el nombre perdería el sufijo y podría ser el de la base de desarrollo.
  if (Buffer.byteLength(name) > MAX_NAME_BYTES) {
    throw new Error(`El nombre de la base de DATABASE_URL es demasiado largo: con ${SUFFIX} no puede superar los ${MAX_NAME_BYTES} bytes.`);
  }
  return { name, url: withDatabase(developmentUrl, name), adminUrl: withDatabase(developmentUrl, "postgres") };
}

// Borrarla y no vaciar sus tablas: si cambia una migración ya aplicada, la base anterior no serviría.
async function dropDatabase({ name, adminUrl }: E2eDatabase): Promise<void> {
  const client = new pg.Client({ connectionString: adminUrl, connectionTimeoutMillis: TIMEOUT_MS });
  try {
    await client.connect();
    // FORCE cierra las conexiones que haya dejado una ejecución interrumpida.
    await client.query(`DROP DATABASE IF EXISTS ${client.escapeIdentifier(name)} WITH (FORCE)`);
  } catch (error) {
    // Un DatabaseError es una respuesta de PostgreSQL, como una contraseña incorrecta. Cualquier otro
    // significa que no se pudo hablar con él.
    if (!(error instanceof pg.DatabaseError)) throw new Error(POSTGRES_DOWN);
    throw new Error(`PostgreSQL no permitió preparar la base de las pruebas: ${error.message}`);
  } finally {
    await client.end();
  }
}

const database = deriveE2eDatabase(process.env.DATABASE_URL);
await dropDatabase(database);
migrateDatabase(database.url, process.cwd());

const connection = createConnection(database.url);
try {
  await seedDatabase(connection.prisma);
} finally {
  await connection.close();
}

// server.ts lee su configuración al importarse: por eso no puede ser un import del inicio.
process.env.DATABASE_URL = database.url;
await import("../server.ts");
