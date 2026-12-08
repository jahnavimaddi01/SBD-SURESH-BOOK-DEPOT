"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Banknote,
  CheckCircle2,
  Clock3,
  CreditCard,
  RefreshCw,
  Search,
  XCircle,
} from "lucide-react";

type Payment = {
  id: string;
  method: string;
  amount: number;
  unallocatedAmount: number;
  verificationStatus: string;
  transactionReference: string | null;
  chequeNumber: string | null;
  chequeDate: string | null;
  chequeClearedAt: string | null;
  chequeBouncedAt: string | null;
  notes: string | null;
  createdAt: string;
  order: {
    invoiceNumber: string | null;
    orderNumber: string;
    customerName: string | null;
    customerPhone: string | null;
    totalAmount: number;
    status: string;
  } | null;
};

const money = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount || 0);

const dateTime = (value: string) =>
  new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    VERIFIED: "bg-green-100 text-green-800",
    PENDING: "bg-amber-100 text-amber-800",
    REJECTED: "bg-red-100 text-red-800",
  };

  const Icon =
    status === "VERIFIED"
      ? CheckCircle2
      : status === "REJECTED"
        ? XCircle
        : Clock3;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
        styles[status] || "bg-gray-100 text-gray-700"
      }`}
    >
      <Icon size={13} />
      {status}
    </span>
  );
}

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadPayments = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/payments", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load payments.");
      }

      setPayments(data.payments || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load payments."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const filteredPayments = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return payments;

    return payments.filter((payment) => {
      const values = [
        payment.order?.invoiceNumber,
        payment.order?.orderNumber,
        payment.order?.customerName,
        payment.order?.customerPhone,
        payment.method,
        payment.verificationStatus,
        payment.transactionReference,
        payment.chequeNumber,
      ];

      return values.some((value) =>
        String(value || "").toLowerCase().includes(query)
      );
    });
  }, [payments, search]);

  const totalCollected = payments
    .filter((payment) => payment.verificationStatus === "VERIFIED")
    .reduce((sum, payment) => sum + payment.amount, 0);

  const pendingAmount = payments
    .filter((payment) => payment.verificationStatus === "PENDING")
    .reduce((sum, payment) => sum + payment.amount, 0);

  const verifiedCount = payments.filter(
    (payment) => payment.verificationStatus === "VERIFIED"
  ).length;

  return (
    <main className="space-y-6 p-4 md:p-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-blue-700">
            <CreditCard size={17} />
            SBD RETAIL
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Payments
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            View and track payments received by Suresh Book Depot.
          </p>
        </div>

        <button
          onClick={loadPayments}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Total Payments
            </p>
            <CreditCard className="text-blue-600" size={21} />
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">
            {payments.length}
          </p>
          <p className="mt-1 text-xs text-slate-400">Recorded SBD payments</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Verified Amount
            </p>
            <Banknote className="text-green-600" size={21} />
          </div>
          <p className="mt-3 text-2xl font-bold text-green-700">
            {money(totalCollected)}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            From verified payment records
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Pending Amount
            </p>
            <Clock3 className="text-amber-600" size={21} />
          </div>
          <p className="mt-3 text-2xl font-bold text-amber-700">
            {money(pendingAmount)}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Awaiting verification
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Verified Transactions
            </p>
            <CheckCircle2 className="text-green-600" size={21} />
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">
            {verifiedCount}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Successfully verified
          </p>
        </div>
      </div>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-bold text-slate-900">Payment History</h2>
            <p className="mt-1 text-xs text-slate-500">
              Latest 200 SBD payment records
            </p>
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search invoice, customer, method..."
              className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>

        {error && (
          <div className="m-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="p-12 text-center text-sm text-slate-500">
            Loading payment records...
          </div>
        ) : filteredPayments.length === 0 ? (
          <div className="p-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100">
              <CreditCard className="text-slate-400" size={23} />
            </div>
            <h3 className="mt-4 font-semibold text-slate-800">
              {search ? "No matching payments" : "No payments recorded yet"}
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              {search
                ? "Try a different search term."
                : "Payments will appear here automatically when transactions are recorded through the system."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Date</th>
                  <th className="px-5 py-3 font-semibold">Invoice</th>
                  <th className="px-5 py-3 font-semibold">Customer</th>
                  <th className="px-5 py-3 font-semibold">Method</th>
                  <th className="px-5 py-3 font-semibold">Reference</th>
                  <th className="px-5 py-3 text-right font-semibold">Amount</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPayments.map((payment) => (
                  <tr key={payment.id} className="hover:bg-slate-50">
                    <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                      {dateTime(payment.createdAt)}
                    </td>
                    <td className="px-5 py-4 font-semibold text-blue-700">
                      {payment.order?.invoiceNumber ||
                        payment.order?.orderNumber ||
                        "—"}
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-medium text-slate-800">
                        {payment.order?.customerName || "Walk-in Customer"}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {payment.order?.customerPhone || ""}
                      </p>
                    </td>
                    <td className="px-5 py-4 font-medium text-slate-700">
                      {payment.method.replaceAll("_", " ")}
                    </td>
                    <td className="px-5 py-4 text-slate-500">
                      {payment.transactionReference ||
                        payment.chequeNumber ||
                        "—"}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-right font-bold text-slate-900">
                      {money(payment.amount)}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={payment.verificationStatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-400">
          Showing {filteredPayments.length} of {payments.length} loaded records
        </div>
      </section>
    </main>
  );
}
