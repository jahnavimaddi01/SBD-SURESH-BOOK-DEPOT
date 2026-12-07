import { Truck } from "lucide-react";
import { ModulePlaceholder } from "@/components/dashboard/ModulePlaceholder";
import { MODULE_PREVIEW_CONFIGS } from "@/data/sampleDashboardData";

export default function DispatchPage() {
  return (
    <ModulePlaceholder
      config={MODULE_PREVIEW_CONFIGS.dispatch}
      icon={Truck}
    />
  );
}
