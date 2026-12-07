import { Settings } from "lucide-react";
import { ModulePlaceholder } from "@/components/dashboard/ModulePlaceholder";
import { MODULE_PREVIEW_CONFIGS } from "@/data/sampleDashboardData";

export default function SettingsPage() {
  return (
    <ModulePlaceholder
      config={MODULE_PREVIEW_CONFIGS.settings}
      icon={Settings}
    />
  );
}
