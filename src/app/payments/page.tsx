import { CreditCard } from "lucide-react";
import { ModulePlaceholder } from "@/components/dashboard/ModulePlaceholder";
import { MODULE_PREVIEW_CONFIGS } from "@/data/sampleDashboardData";

export default function PaymentsPage() {
  return (
    <ModulePlaceholder
      config={MODULE_PREVIEW_CONFIGS.payments}
      icon={CreditCard}
    />
  );
}
