import { ShoppingBag } from "lucide-react";
import { ModulePlaceholder } from "@/components/dashboard/ModulePlaceholder";
import { MODULE_PREVIEW_CONFIGS } from "@/data/sampleDashboardData";

export default function OrdersPage() {
  return (
    <ModulePlaceholder
      config={MODULE_PREVIEW_CONFIGS.orders}
      icon={ShoppingBag}
    />
  );
}
