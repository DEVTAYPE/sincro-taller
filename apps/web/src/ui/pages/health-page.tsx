import { HealthStatus } from "../organisms/health-status";
import { PageLayout } from "../templates/page-layout";

export function HealthPage() {
  return (
    <PageLayout title="Estado del servicio">
      <HealthStatus />
    </PageLayout>
  );
}
