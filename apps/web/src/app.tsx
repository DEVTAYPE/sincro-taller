import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { createBrowserRouter, Navigate } from "react-router";
import { RouterProvider } from "react-router/dom";
import { ErrorPage } from "./ui/pages/error-page";
import { HealthPage } from "./ui/pages/health-page";
import { LoginPage } from "./ui/pages/login-page";
import { OrdersPage } from "./ui/pages/orders-page";
import { ProtectedPage } from "./ui/pages/protected-page";

type AppRouter = ReturnType<typeof createBrowserRouter>;

// Función y no constante: cada prueba crea su propio router.
export function createAppRouter(): AppRouter {
  return createBrowserRouter([
    {
      errorElement: <ErrorPage />,
      children: [
        { path: "/", element: <Navigate to="/pedidos" replace /> },
        { path: "/login", element: <LoginPage /> },
        { path: "/salud", element: <HealthPage /> },
        { element: <ProtectedPage />, children: [{ path: "/pedidos", element: <OrdersPage /> }] },
      ],
    },
  ]);
}

interface AppProps {
  router: AppRouter;
  queryClient: QueryClient;
}

export function App({ router, queryClient }: AppProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
