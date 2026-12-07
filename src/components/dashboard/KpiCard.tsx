import type { LucideIcon } from "lucide-react";
import type { OverviewKpi } from "@/data/sampleDashboardData";

interface KpiCardProps {
  kpi: OverviewKpi;
  icon: LucideIcon;
}

const TONE_STYLES: Record<
  OverviewKpi["tone"],
  { iconBox: string; badge: string }
> = {
  blue: {
    iconBox: "bg-blue-50 text-blue-600 ring-blue-100",
    badge: "bg-blue-50 text-blue-700 border-blue-200",
  },
  emerald: {
    iconBox: "bg-emerald-50 text-emerald-600 ring-emerald-100",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  amber: {
    iconBox: "bg-amber-50 text-amber-600 ring-amber-100",
    badge: "bg-amber-50 text-amber-700 border-amber-200",
  },
  rose: {
    iconBox: "bg-rose-50 text-rose-600 ring-rose-100",
    badge: "bg-rose-50 text-rose-700 border-rose-200",
  },
};

export function KpiCard({ kpi, icon: Icon }: KpiCardProps) {
  const styles = TONE_STYLES[kpi.tone];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl ring-1 ${styles.iconBox}`}
        >
          <Icon className="h-5 w-5" />
        </div>
        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${styles.badge}`}
        >
          {kpi.badgeText}
        </span>
      </div>

      <div className="mt-4">
        <p className="text-sm font-medium text-slate-500">{kpi.label}</p>
        <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {kpi.value}
        </p>
        <p className="mt-1.5 text-xs text-slate-500">{kpi.helperText}</p>
      </div>
    </div>
  );
}
