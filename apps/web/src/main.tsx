import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { PaginaSalud } from "./ui/pages/health-page";

const raiz = document.getElementById("root");
if (!raiz) throw new Error("Falta el elemento #root en index.html");

const queryClient = new QueryClient();

createRoot(raiz).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <PaginaSalud />
    </QueryClientProvider>
  </StrictMode>,
);
