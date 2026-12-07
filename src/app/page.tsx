import {
  AlertTriangle,
  BookOpen,
  Clock,
  IndianRupee,
} from "lucide-react";
import { BestSellingBooks } from "@/components/dashboard/BestSellingBooks";
import { KpiCard } from "@/components/dashboard/KpiCard";
import { MonthlySalesChart } from "@/components/dashboard/MonthlySalesChart";
import { RecentSalesTable } from "@/components/dashboard/RecentSalesTable";
import { SampleDataNotice } from "@/components/dashboard/SampleDataNotice";
import {
  OVERVIEW_KPIS,
  SAMPLE_BEST_SELLING_BOOKS,
  SAMPLE_MONTHLY_SALES,
  SAMPLE_RECENT_SALES,
  type OverviewKpi,
} from "@/data/sampleDashboardData";

const KPI_ICONS: Record<OverviewKpi["id"], typeof BookOpen> = {
  "total-books": BookOpen,
  "todays-sales": IndianRupee,
  "pending-orders": Clock,
  "low-stock": AlertTriangle,
};

export default function OverviewPage() {
  return (
    <div className="space-y-6">
      <SampleDataNotice />

      {/* Store Welcome Strip */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-xs sm:px-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
            Suresh Book Depot · Since 1977
          </p>
          <h2 className="mt-0.5 text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
            Smart Retail &amp; Bookstore Intelligence Overview
          </h2>
        </div>
        <div className="text-xs text-slate-500 sm:text-right">
          <p className="font-medium text-slate-700">Admin Dashboard UI</p>
          <p>Sample data preview · Stage 2</p>
        </div>
      </section>

      {/* 4 Required KPI Cards */}
      <section
        aria-label="Key store metrics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {OVERVIEW_KPIS.map((kpi) => (
          <KpiCard key={kpi.id} kpi={kpi} icon={KPI_ICONS[kpi.id]} />
        ))}
      </section>

      {/* Monthly Sales Chart + Best-Selling Books */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <MonthlySalesChart data={SAMPLE_MONTHLY_SALES} />
        </div>
        <div className="xl:col-span-1">
          <BestSellingBooks books={SAMPLE_BEST_SELLING_BOOKS} />
        </div>
      </div>

      {/* Recent Sales Table */}
      <RecentSalesTable sales={SAMPLE_RECENT_SALES} />
    </div>
  );
}
