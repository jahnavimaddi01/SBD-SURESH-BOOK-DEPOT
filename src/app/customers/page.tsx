import { Users } from "lucide-react";
import { ModulePlaceholder } from "@/components/dashboard/ModulePlaceholder";
import { MODULE_PREVIEW_CONFIGS } from "@/data/sampleDashboardData";

export default function CustomersPage() {
  return (
    <ModulePlaceholder
      config={MODULE_PREVIEW_CONFIGS.customers}
      icon={Users}
    />
  );
}
