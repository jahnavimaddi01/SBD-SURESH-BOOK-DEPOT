"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  Printer,
  ReceiptText,
  ChevronRight,
  ArrowLeft,
} from "lucide-react";

type InvoiceItem = {
  id: string;
  bookTitle: string;
  author: string | null;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
};

type InvoicePayment = {
  method: string;
  amount: number;
  verificationStatus: string;
  transactionReference: string | null;
  createdAt: string;
};

type Invoice = {
  id: string;
  invoiceNumber: string | null;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  customerName: string | null;
  customerPhone: string | null;
  createdAt: string;
  subtotal: number;
  discountAmount: number;
  totalAmount: number;
  items: InvoiceItem[];
  payments: InvoicePayment[];
};

const currency = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);

const dateTime = (value: string) =>
  new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

export default function OrdersPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [selected, setSelected] = useState<Invoice | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadInvoices = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/orders", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load invoices.");
      }

      setInvoices(data.invoices || []);

      setSelected((current) => {
        if (!current) return null;
        return (
          (data.invoices || []).find(
            (invoice: Invoice) => invoice.id === current.id
          ) || null
        );
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load invoices."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInvoices();
  }, [loadInvoices]);

  const filteredInvoices = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return invoices;

    return invoices.filter((invoice) =>
      [
        invoice.invoiceNumber,
        invoice.orderNumber,
        invoice.customerName,
        invoice.customerPhone,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term))
    );
  }, [invoices, search]);

  const totalSales = invoices.reduce(
    (sum, invoice) => sum + invoice.totalAmount,
    0
  );

  return (
    <main className="min-h-screen bg-slate-50 p-4 text-slate-900 md:p-8">
      <style jsx global>{`
        @media print {
          @page {
            size: A4;
            margin: 15mm;
          }

          body * {
            visibility: hidden !important;
          }

          .invoice-print-area,
          .invoice-print-area * {
            visibility: visible !important;
          }

          .invoice-print-area {
            position: absolute !important;
            inset: 0 auto auto 0 !important;
            width: 100% !important;
            background: white !important;
            color: black !important;
            padding: 0 !important;
            box-shadow: none !important;
            border: none !important;
          }

          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <div className="mx-auto max-w-7xl">
        <div className="no-print mb-7 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-blue-700">
              <ReceiptText size={18} />
              SBD RETAIL MANAGEMENT
            </div>
            <h1 className="text-3xl font-bold tracking-tight">
              Invoice History
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Suresh Book Depot · Retail bills and receipts
            </p>
          </div>

          <button
            onClick={loadInvoices}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold hover:bg-slate-100 disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {!selected && (
          <>
            <div className="no-print mb-6 grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-sm text-slate-500">Invoices loaded</p>
                <p className="mt-2 text-3xl font-bold">
                  {invoices.length}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-sm text-slate-500">
                  Total value of loaded invoices
                </p>
                <p className="mt-2 text-3xl font-bold text-blue-700">
                  {currency(totalSales)}
                </p>
              </div>
            </div>

            <div className="no-print mb-5 flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
              <Search size={19} className="text-slate-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search invoice number or customer..."
                className="w-full bg-transparent text-sm outline-none"
              />
            </div>

            {error && (
              <div className="no-print mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {error}
              </div>
            )}

            <section className="no-print overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-200 px-5 py-4">
                <h2 className="font-bold">SBD Retail Invoices</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Showing the latest 100 invoices
                </p>
              </div>

              {loading ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  Loading invoices...
                </div>
              ) : filteredInvoices.length === 0 ? (
                <div className="p-12 text-center">
                  <ReceiptText
                    size={36}
                    className="mx-auto mb-3 text-slate-300"
                  />
                  <p className="font-semibold">No invoices found</p>
                  <p className="mt-1 text-sm text-slate-500">
                    {invoices.length === 0
                      ? "Completed SBD bills will appear here."
                      : "Try another invoice number or customer name."}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {filteredInvoices.map((invoice) => (
                    <button
                      key={invoice.id}
                      onClick={() => setSelected(invoice)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-slate-50"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-bold text-blue-800">
                          {invoice.invoiceNumber || invoice.orderNumber}
                        </p>
                        <p className="mt-1 text-sm text-slate-600">
                          {invoice.customerName || "Walk-in Customer"}
                          {invoice.customerPhone
                            ? ` · ${invoice.customerPhone}`
                            : ""}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {dateTime(invoice.createdAt)} ·{" "}
                          {invoice.items.length} book line(s)
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-3">
                        <div className="text-right">
                          <p className="font-bold">
                            {currency(invoice.totalAmount)}
                          </p>
                          <p className="mt-1 text-xs text-green-700">
                            {invoice.paymentStatus}
                          </p>
                        </div>
                        <ChevronRight
                          size={19}
                          className="text-slate-400"
                        />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {selected && (
          <div>
            <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3">
              <button
                onClick={() => setSelected(null)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200"
              >
                <ArrowLeft size={17} />
                Back to invoices
              </button>

              <button
                onClick={() => window.print()}
                className="flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-blue-800"
              >
                <Printer size={17} />
                Print Invoice
              </button>
            </div>

            <article className="invoice-print-area mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-10">
              <header className="flex flex-wrap items-start justify-between gap-5 border-b-2 border-slate-800 pb-6">
                <div>
                  <h2 className="text-2xl font-black tracking-tight">
                    SURESH BOOK DEPOT
                  </h2>
                  <p className="mt-1 text-sm font-semibold text-slate-600">
                    Since 1977
                  </p>
                  <p className="mt-3 text-xs text-slate-500">
                    Retail Sales Invoice
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-xs font-bold uppercase tracking-widest text-slate-500">
                    Invoice
                  </p>
                  <p className="mt-1 break-all text-lg font-bold">
                    {selected.invoiceNumber || selected.orderNumber}
                  </p>
                  <p className="mt-2 text-sm text-slate-600">
                    {dateTime(selected.createdAt)}
                  </p>
                </div>
              </header>

              <section className="grid gap-5 border-b border-slate-200 py-6 sm:grid-cols-2">
                <div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                    Bill To
                  </p>
                  <p className="font-semibold">
                    {selected.customerName || "Walk-in Customer"}
                  </p>
                  {selected.customerPhone && (
                    <p className="mt-1 text-sm text-slate-600">
                      {selected.customerPhone}
                    </p>
                  )}
                </div>

                <div className="sm:text-right">
                  <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                    Payment Status
                  </p>
                  <p className="font-bold text-green-700">
                    {selected.paymentStatus}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">
                    Order: {selected.status}
                  </p>
                </div>
              </section>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b-2 border-slate-800 text-left">
                      <th className="py-3 pr-2">Book</th>
                      <th className="px-2 py-3 text-center">Qty</th>
                      <th className="px-2 py-3 text-right">Price</th>
                      <th className="py-3 pl-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selected.items.map((item) => (
                      <tr
                        key={item.id}
                        className="border-b border-slate-100"
                      >
                        <td className="py-4 pr-2">
                          <p className="font-semibold">{item.bookTitle}</p>
                          {item.author && (
                            <p className="mt-1 text-xs text-slate-500">
                              {item.author}
                            </p>
                          )}
                        </td>
                        <td className="px-2 py-4 text-center">
                          {item.quantity}
                        </td>
                        <td className="px-2 py-4 text-right">
                          {currency(item.unitPrice)}
                        </td>
                        <td className="py-4 pl-2 text-right font-semibold">
                          {currency(item.totalAmount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <section className="ml-auto mt-6 max-w-xs space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Subtotal</span>
                  <span>{currency(selected.subtotal)}</span>
                </div>

                {selected.discountAmount > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Discount</span>
                    <span>
                      -{currency(selected.discountAmount)}
                    </span>
                  </div>
                )}

                <div className="flex justify-between border-t-2 border-slate-800 pt-3 text-lg font-black">
                  <span>Total</span>
                  <span>{currency(selected.totalAmount)}</span>
                </div>
              </section>

              <section className="mt-8 border-t border-slate-200 pt-5">
                <p className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                  Payment Details
                </p>

                {selected.payments.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No payment details recorded.
                  </p>
                ) : (
                  selected.payments.map((payment, index) => (
                    <div
                      key={index}
                      className="mb-2 flex flex-wrap justify-between gap-2 text-sm"
                    >
                      <span>
                        {payment.method}
                        {payment.transactionReference
                          ? ` · Ref: ${payment.transactionReference}`
                          : ""}
                      </span>
                      <span className="font-semibold">
                        {currency(payment.amount)}
                      </span>
                    </div>
                  ))
                )}
              </section>

              <footer className="mt-12 border-t border-slate-200 pt-5 text-center">
                <p className="font-bold">Thank you for shopping with us!</p>
                <p className="mt-1 text-xs text-slate-500">
                  Suresh Book Depot · Since 1977
                </p>
              </footer>
            </article>
          </div>
        )}
      </div>
    </main>
  );
}
