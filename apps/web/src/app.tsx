import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { createBrowserRouter, Navigate } from "react-router";
import { RouterProvider } from "react-router/dom";
import { EditOrderPage } from "./ui/pages/edit-order-page";
import { ErrorPage } from "./ui/pages/error-page";
import { HealthPage } from "./ui/pages/health-page";
import { LoginPage } from "./ui/pages/login-page";
import { NewOrderPage } from "./ui/pages/new-order-page";
import { OrderPage } from "./ui/pages/order-page";
import { OrdersPage } from "./ui/pages/orders-page";
import { ProtectedPage } from "./ui/pages/protected-page";
import { TrackingPage } from "./ui/pages/tracking-page";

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
        // Fuera de la página protegida: la abre el cliente, que no tiene sesión.
        { path: "/seguimiento/:token", element: <TrackingPage /> },
        {
          element: <ProtectedPage />,
          children: [
            { path: "/pedidos", element: <OrdersPage /> },
            { path: "/pedidos/nuevo", element: <NewOrderPage /> },
            { path: "/pedidos/:id", element: <OrderPage /> },
            { path: "/pedidos/:id/editar", element: <EditOrderPage /> },
          ],
        },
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
