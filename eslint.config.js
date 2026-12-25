import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig(
  globalIgnores(["**/dist/", "apps/api/src/generado/", "**/coverage/", "**/playwright-report/", "**/test-results/"]),
  {
    files: ["**/*.{js,ts,tsx}"],
    extends: [tseslint.configs.recommended],
    rules: {
      // Ya vienen en "recommended". Se repiten para que una actualización no las relaje.
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/ban-ts-comment": "error",
    },
  },
);
