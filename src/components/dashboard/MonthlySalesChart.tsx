"use client";

import { useState } from "react";
import { BarChart3 } from "lucide-react";
import type { MonthlySalesPoint } from "@/data/sampleDashboardData";

interface MonthlySalesChartProps {
  data: MonthlySalesPoint[];
}

function formatInrCompact(amount: number): string {
  if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(2)}L`;
  }
  return `₹${Math.round(amount / 1000)}k`;
}

function formatInrFull(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function MonthlySalesChart({ data }: MonthlySalesChartProps) {
  const [selectedMonth, setSelectedMonth] = useState<string>(
    data[data.length - 1]?.month ?? ""
  );

  const maxTotal = Math.max(...data.map((d) => d.total), 1);
  const activePoint =
    data.find((d) => d.month === selectedMonth) ?? data[data.length - 1];
  const sixMonthTotal = data.reduce((sum, item) => sum + item.total, 0);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-blue-600" />
            <h2 className="text-base font-semibold text-slate-900 sm:text-lg">
              Monthly Sales
            </h2>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
              Sample Chart
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            6-month sample revenue split across In-Store POS and Online Orders
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-blue-600" />
            In-Store POS
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-sky-300" />
            Online Orders
          </span>
        </div>
      </div>

      {/* Selected Month Summary Strip */}
      {activePoint && (
        <div className="mt-5 grid grid-cols-1 gap-3 rounded-xl border border-slate-100 bg-slate-50/80 p-3.5 sm:grid-cols-3">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Selected ({activePoint.month} Sample)
            </p>
            <p className="mt-0.5 text-lg font-bold text-slate-900">
              {formatInrFull(activePoint.total)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
              In-Store / Online
            </p>
            <p className="mt-0.5 text-sm font-semibold text-slate-700">
              {formatInrCompact(activePoint.inStore)} /{" "}
              {formatInrCompact(activePoint.online)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
              6-Month Sample Total
            </p>
            <p className="mt-0.5 text-sm font-semibold text-blue-700">
              {formatInrFull(sixMonthTotal)}
            </p>
          </div>
        </div>
      )}

      {/* Bar Chart */}
      <div className="mt-6">
        <div className="grid h-56 grid-cols-6 items-end gap-3 border-b border-slate-200 pb-3 sm:gap-5">
          {data.map((point) => {
            const totalHeightPct = Math.max(
              Math.round((point.total / maxTotal) * 100),
              12
            );
            const inStoreSharePct = Math.round(
              (point.inStore / point.total) * 100
            );
            const onlineSharePct = 100 - inStoreSharePct;
            const isSelected = point.month === selectedMonth;

            return (
              <button
                key={point.month}
                type="button"
                onClick={() => setSelectedMonth(point.month)}
                onMouseEnter={() => setSelectedMonth(point.month)}
                className="group flex h-full flex-col items-center justify-end focus:outline-none"
              >
                <span
                  className={`mb-2 text-[11px] font-semibold transition-colors ${
                    isSelected
                      ? "text-blue-700"
                      : "text-slate-500 group-hover:text-slate-800"
                  }`}
                >
                  {formatInrCompact(point.total)}
                </span>

                <div
                  style={{ height: `${totalHeightPct}%` }}
                  className={`flex w-full max-w-[44px] flex-col overflow-hidden rounded-t-lg transition-all ${
                    isSelected
                      ? "ring-2 ring-blue-500 ring-offset-2"
                      : "opacity-90 group-hover:opacity-100"
                  }`}
                >
                  <div
                    style={{ height: `${onlineSharePct}%` }}
                    className="w-full bg-sky-300"
                    title={`Online (${point.month}): ${formatInrFull(point.online)}`}
                  />
                  <div
                    style={{ height: `${inStoreSharePct}%` }}
                    className="w-full bg-blue-600"
                    title={`In-Store (${point.month}): ${formatInrFull(point.inStore)}`}
                  />
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-2.5 grid grid-cols-6 gap-3 text-center sm:gap-5">
          {data.map((point) => {
            const isSelected = point.month === selectedMonth;
            return (
              <span
                key={point.month}
                className={`text-xs font-medium ${
                  isSelected ? "font-semibold text-blue-700" : "text-slate-500"
                }`}
              >
                {point.month}
              </span>
            );
          })}
        </div>
      </div>
    </section>
  );
}
