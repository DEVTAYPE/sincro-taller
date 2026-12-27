import react from "@vitejs/plugin-react";
// De Vitest y no de Vite: es la misma función, y además conoce la opción "test".
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Si el puerto está ocupado, falla con un aviso en vez de cambiar de puerto.
    strictPort: true,
    // El navegador ve un solo origen: no hace falta CORS. "vite preview" usa este mismo proxy, y las
    // pruebas de e2e/ lo dirigen con API_URL a su propia API.
    proxy: { "/api": process.env.API_URL ?? "http://localhost:3000" },
  },
  test: {
    environment: "jsdom",
    setupFiles: "src/testing/setup.ts",
  },
});
