import { relative, sep } from "node:path";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

// Minúsculas y guiones, con sufijos opcionales después de un punto: "health-page.test.ts".
const KEBAB_CASE = /^[a-z0-9]+(-[a-z0-9]+)*(\.[a-z0-9]+(-[a-z0-9]+)*)*$/;

// Regla propia y no un plugin: son pocas líneas y evita una dependencia.
const kebabCasePath = {
  create: (context) => ({
    Program() {
      // Desde este archivo y no desde context.cwd: un editor puede arrancar ESLint en una
      // carpeta superior, cuyo nombre no depende del proyecto.
      const parts = relative(import.meta.dirname, context.filename).split(sep);
      const invalid = parts.filter((part) => !KEBAB_CASE.test(part));
      if (invalid.length > 0) {
        context.report({
          loc: { line: 1, column: 0 },
          message: `Usa minúsculas y guiones en archivos y carpetas: ${invalid.join(", ")}`,
        });
      }
    },
  }),
};

export default defineConfig(
  globalIgnores([
    "**/dist/",
    "apps/api/src/infrastructure/database/generated/",
    "**/coverage/",
    "**/playwright-report/",
    "**/test-results/",
  ]),
  {
    files: ["**/*.{js,ts,tsx}"],
    extends: [tseslint.configs.recommended],
    plugins: { local: { rules: { "kebab-case-path": kebabCasePath } } },
    rules: {
      "local/kebab-case-path": "error",
      // Ya vienen en "recommended". Se repiten para que una actualización no las relaje.
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/ban-ts-comment": "error",
    },
  },
);
