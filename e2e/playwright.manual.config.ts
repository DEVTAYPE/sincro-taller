import { defineConfig } from "@playwright/test";
import baseConfig from "./playwright.config";

// Toma las imágenes de MANUAL.md con "npm run capturas". Aparte de playwright.config.ts para que las pruebas no
// las reemplacen en cada ejecución. De él hereda los servidores y, con ellos, la base de las pruebas, que empieza
// solo con los datos de ejemplo.
export default defineConfig(baseConfig, {
  testDir: "manual",
  projects: [
    {
      name: "chromium",
      // El ancho del contenido, sin márgenes vacíos: así el texto se lee al reducir la imagen. El alto es solo
      // el mínimo, porque cada imagen muestra la página entera.
      use: { viewport: { width: 1024, height: 480 } },
    },
  ],
});
