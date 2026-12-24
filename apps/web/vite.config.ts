import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Si el puerto está ocupado, falla con un aviso en vez de cambiar de puerto.
    strictPort: true,
    // El navegador ve un solo origen: no hace falta CORS.
    proxy: { "/api": "http://localhost:3000" },
  },
});
