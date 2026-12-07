import { Sparkles } from "lucide-react";
import { ModulePlaceholder } from "@/components/dashboard/ModulePlaceholder";
import { MODULE_PREVIEW_CONFIGS } from "@/data/sampleDashboardData";

export default function AiInsightsPage() {
  return (
    <ModulePlaceholder
      config={MODULE_PREVIEW_CONFIGS["ai-insights"]}
      icon={Sparkles}
    />
  );
}
