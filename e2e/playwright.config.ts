import { defineConfig, devices } from "@playwright/test";

// Distintos de los de desarrollo (3000 y 5173), para poder ejecutar las pruebas con "npm run dev" abierto.
const API_PORT = 3100;
const WEB_PORT = 5273;
const OUT_DIR = "../../e2e/dist";

export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  // Un reintento escondería una prueba inestable.
  retries: 0,
  reporter: "list",
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        locale: "es-PE",
        // "locale" no cambia el orden del campo de fecha: sin esto, primero iría el mes.
        launchOptions: { args: ["--lang=es-PE"] },
      },
    },
  ],
  // reuseExistingServer: false. Reutilizar un servidor de desarrollo escribiría en su base.
  // "port" y no "url", aunque Playwright lo dé por obsoleto: con "url", un programa ajeno que responde 404 o
  // no habla HTTP no cuenta como puerto ocupado, y el comando espera un minuto sin decir por qué.
  webServer: [
    {
      name: "API",
      command: "npm run start:e2e",
      cwd: "../apps/api",
      port: API_PORT,
      reuseExistingServer: false,
      // Ganan a las del .env, salvo DATABASE_URL: de ella, start-e2e.ts deriva la base de las pruebas.
      env: {
        PORT: String(API_PORT),
        SESSION_SECRET: "solo-para-pruebas",
        COOKIE_SECURE: "false",
        ALLOW_SIMULATED_FAILURE: "true",
      },
    },
    {
      name: "Web",
      // Compilada, como se publica. En e2e/dist y no en apps/web/dist: esta versión lleva el modo prueba activo.
      command: `npx vite build --outDir ${OUT_DIR} --emptyOutDir && npx vite preview --outDir ${OUT_DIR} --port ${WEB_PORT} --strictPort`,
      cwd: "../apps/web",
      port: WEB_PORT,
      reuseExistingServer: false,
      env: { API_URL: `http://localhost:${API_PORT}`, VITE_TEST_MODE: "true" },
    },
  ],
});
