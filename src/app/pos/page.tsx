import { ReceiptText } from "lucide-react";
import { ModulePlaceholder } from "@/components/dashboard/ModulePlaceholder";
import { MODULE_PREVIEW_CONFIGS } from "@/data/sampleDashboardData";

export default function PosPage() {
  return (
    <ModulePlaceholder
      config={MODULE_PREVIEW_CONFIGS.pos}
      icon={ReceiptText}
    />
  );
}
