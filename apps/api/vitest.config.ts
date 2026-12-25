import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globalSetup: "src/pruebas/prepararBase.ts",
    // Los archivos comparten la base de pruebas: en paralelo, uno vaciaría las tablas de otro.
    fileParallelism: false,
  },
});
