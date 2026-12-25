// Al terminar cada turno: si hay cambios en TypeScript, ejecuta el typecheck.
// Si falla, Claude recibe el error y sigue trabajando.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const raiz = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const entrada = JSON.parse(readFileSync(0, "utf8"));

// Evita un bucle: si este hook ya lo hizo continuar una vez, lo deja terminar.
if (entrada.stop_hook_active) process.exit(0);

const git = spawnSync("git", ["status", "--porcelain", "-uall"], { cwd: raiz, encoding: "utf8" });
if (!/\.tsx?"?$/m.test(git.stdout ?? "")) process.exit(0);

const r = spawnSync("npm run typecheck", { cwd: raiz, encoding: "utf8", shell: true });
if (r.status !== 0) {
  console.error(`El typecheck falla:\n${r.stdout}${r.stderr}`);
  process.exit(2);
}
