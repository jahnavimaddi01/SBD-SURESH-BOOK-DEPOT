import Link from "next/link";
import { ArrowRight, Award } from "lucide-react";
import type { SampleBestSeller } from "@/data/sampleDashboardData";

interface BestSellingBooksProps {
  books: SampleBestSeller[];
}

export function BestSellingBooks({ books }: BestSellingBooksProps) {
  return (
    <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-blue-600" />
            <h2 className="text-base font-semibold text-slate-900 sm:text-lg">
              Best-Selling Books
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Top sample titles by units moved
          </p>
        </div>

        <Link
          href="/inventory"
          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
        >
          <span>Inventory</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="mt-5 flex-1 space-y-3">
        {books.map((book) => {
          const isLowStock = book.stockLeft <= 8;

          return (
            <div
              key={book.rank}
              className="flex items-start justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3 transition-colors hover:border-blue-200 hover:bg-blue-50/30"
            >
              <div className="flex min-w-0 items-start gap-3">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                    book.rank === 1
                      ? "bg-blue-600 text-white"
                      : "bg-white text-slate-700 ring-1 ring-slate-200"
                  }`}
                >
                  #{book.rank}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {book.title}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {book.author} · {book.category}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-medium text-slate-600">
                      {book.unitsSold} sold (sample)
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        isLowStock
                          ? "bg-rose-50 text-rose-700 ring-1 ring-rose-200"
                          : "bg-slate-200/70 text-slate-700"
                      }`}
                    >
                      {book.stockLeft} in stock
                    </span>
                  </div>
                </div>
              </div>

              <div className="shrink-0 text-right">
                <p className="text-sm font-bold text-slate-900">
                  {book.revenue}
                </p>
                <p className="text-[11px] text-slate-400">Sample rev</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
