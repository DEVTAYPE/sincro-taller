import { useLocation } from "react-router";
import { readReturnPath } from "../../domain/return-path";
import { OrderForm } from "../organisms/order-form";
import { PageLayout } from "../templates/page-layout";

export function NewOrderPage() {
  const location = useLocation();

  return (
    <PageLayout title="Nuevo pedido">
      <OrderForm returnPath={readReturnPath(location.state)} />
    </PageLayout>
  );
}
