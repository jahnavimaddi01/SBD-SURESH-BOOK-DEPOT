import Link from "next/link";
import { ArrowRight, ReceiptText } from "lucide-react";
import type { SampleSale } from "@/data/sampleDashboardData";

interface RecentSalesTableProps {
  sales: SampleSale[];
}

export function RecentSalesTable({ sales }: RecentSalesTableProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 sm:px-6">
        <div>
          <div className="flex items-center gap-2">
            <ReceiptText className="h-5 w-5 text-blue-600" />
            <h2 className="text-base font-semibold text-slate-900 sm:text-lg">
              Recent Sales
            </h2>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
              Sample Entries
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            Example bills across counter POS and online orders (not real
            transactions)
          </p>
        </div>

        <Link
          href="/pos"
          className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-100"
        >
          <span>Open Billing / POS</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <th className="px-5 py-3 sm:px-6">Sample Bill ID</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Books Summary</th>
              <th className="px-4 py-3">Channel</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-5 py-3 text-right sm:px-6">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sales.map((sale) => (
              <tr
                key={sale.id}
                className="transition-colors hover:bg-slate-50/70"
              >
                <td className="px-5 py-3.5 font-mono text-xs font-semibold text-blue-700 sm:px-6">
                  {sale.id}
                  <span className="block font-sans text-[11px] font-normal text-slate-400">
                    {sale.timeLabel}
                  </span>
                </td>
                <td className="px-4 py-3.5 font-medium text-slate-800">
                  {sale.customer}
                </td>
                <td className="px-4 py-3.5 text-slate-600">
                  <span className="line-clamp-1">{sale.bookSummary}</span>
                  <span className="text-xs text-slate-400">
                    {sale.itemsCount} {sale.itemsCount === 1 ? "item" : "items"}
                  </span>
                </td>
                <td className="px-4 py-3.5">
                  <span className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                    {sale.channel}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-xs font-medium text-slate-600">
                  {sale.paymentMode}
                </td>
                <td className="px-4 py-3.5">
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      sale.status === "Completed"
                        ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                        : "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
                    }`}
                  >
                    {sale.status}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-right font-semibold text-slate-900 sm:px-6">
                  {sale.amount}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
