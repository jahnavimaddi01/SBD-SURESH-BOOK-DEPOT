import { BarChart3 } from "lucide-react";
import { ModulePlaceholder } from "@/components/dashboard/ModulePlaceholder";
import { MODULE_PREVIEW_CONFIGS } from "@/data/sampleDashboardData";

export default function AnalyticsPage() {
  return (
    <ModulePlaceholder
      config={MODULE_PREVIEW_CONFIGS.analytics}
      icon={BarChart3}
    />
  );
}
