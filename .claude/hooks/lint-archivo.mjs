// Después de cada edición: pasa ESLint solo por el archivo cambiado.
// Salir con código 2 le devuelve el error a Claude para que lo corrija.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const raiz = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const entrada = JSON.parse(readFileSync(0, "utf8"));
const archivo = entrada.tool_input?.file_path ?? "";
const eslint = join(raiz, "node_modules", "eslint", "bin", "eslint.js");

if (!/\.(ts|tsx)$/.test(archivo) || !existsSync(archivo) || !existsSync(eslint)) {
  process.exit(0);
}

const r = spawnSync(process.execPath, [eslint, archivo], { cwd: raiz, encoding: "utf8" });
if (r.status !== 0) {
  console.error(`ESLint encontró problemas:\n${r.stdout}${r.stderr}`);
  process.exit(2);
}
