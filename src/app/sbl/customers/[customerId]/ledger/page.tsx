
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

type LedgerEntry = {
  id: string;
  entryType: string;
  amount: number;
  description?: string | null;
  createdAt: string;
  order?: {
    id: string;
    orderNumber: string;
    totalAmount: number;
    paymentStatus: string;
  } | null;
};

type CustomerOrder = {
  id: string;
  orderNumber: string;
  orderAmount: number;
  paidAmount: number;
  outstanding: number;
  paymentStatus: string;
  createdAt: string;
};

type LedgerData = {
  customer: {
    id: string;
    name: string;
    phone?: string | null;
    creditLimit: number;
  };
  ledger: LedgerEntry[];
  orders: CustomerOrder[];
  summary: {
    ledgerDebit: number;
    ledgerCredit: number;
    ledgerBalance: number;
    orderOutstanding: number;
    ledgerNeedsReconciliation: boolean;
  };
};

export default function CustomerLedgerPage() {
  const params = useParams();
  const router = useRouter();
  const customerId = params.customerId as string;

  const [data, setData] = useState<LedgerData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadLedger() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `/api/sbl/customers/${customerId}/ledger`
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to load ledger.");
      }

      setData(result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load ledger."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (customerId) {
      loadLedger();
    }
  }, [customerId]);

  function money(value: number) {
    return `₹${Number(value).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }

  if (loading) {
    return (
      <div className="p-6 text-slate-400">
        Loading customer ledger...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="space-y-4 p-6">
        <p className="text-red-400">
          {error || "Customer ledger not found."}
        </p>
        <button
          onClick={() => router.back()}
          className="rounded-lg border border-slate-600 px-4 py-2 text-white"
        >
          Go back
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <button
            onClick={() => router.push("/sbl/customers")}
            className="mb-2 text-sm text-blue-400 hover:text-blue-300"
          >
            ← Back to SBL customers
          </button>

          <h1 className="text-2xl font-bold text-white">
            {data.customer.name}
          </h1>

          <p className="mt-1 text-sm text-slate-400">
            {data.customer.phone || "No phone number"}
            {" · "}Wholesale customer ledger
          </p>
        </div>

        <button
          onClick={loadLedger}
          className="rounded-lg border border-slate-600 px-4 py-2 text-sm text-white hover:bg-slate-800"
        >
          Refresh
        </button>
      </div>

      {data.summary.ledgerNeedsReconciliation && (
        <div className="rounded-lg border border-amber-700 bg-amber-950/30 p-4 text-sm text-amber-300">
          Ledger and order outstanding do not currently match.
          Reconciliation is required before treating the ledger balance
          as the final customer balance.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-700 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">Order outstanding</p>
          <p className="mt-2 text-2xl font-bold text-amber-400">
            {money(data.summary.orderOutstanding)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-700 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">Ledger balance</p>
          <p className="mt-2 text-2xl font-bold text-white">
            {money(data.summary.ledgerBalance)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-700 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">Credit limit</p>
          <p className="mt-2 text-2xl font-bold text-blue-400">
            {money(data.customer.creditLimit)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-700 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">Ledger payments</p>
          <p className="mt-2 text-2xl font-bold text-emerald-400">
            {money(data.summary.ledgerCredit)}
          </p>
        </div>
      </div>

      <section className="rounded-xl border border-slate-700 bg-slate-900 p-5">
        <h2 className="mb-4 text-lg font-semibold text-white">
          Order outstanding details
        </h2>

        {data.orders.length === 0 ? (
          <p className="py-6 text-center text-slate-400">
            No confirmed wholesale orders found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-700 text-slate-400">
                  <th className="p-3">Order number</th>
                  <th className="p-3">Order amount</th>
                  <th className="p-3">Paid</th>
                  <th className="p-3">Outstanding</th>
                  <th className="p-3">Payment status</th>
                  <th className="p-3">Date</th>
                </tr>
              </thead>
              <tbody>
                {data.orders.map((order) => (
                  <tr
                    key={order.id}
                    className="border-b border-slate-800 text-slate-300"
                  >
                    <td className="p-3 font-medium text-white">
                      {order.orderNumber}
                    </td>
                    <td className="p-3">{money(order.orderAmount)}</td>
                    <td className="p-3 text-emerald-400">
                      {money(order.paidAmount)}
                    </td>
                    <td className="p-3 font-semibold text-amber-400">
                      {money(order.outstanding)}
                    </td>
                    <td className="p-3">
                      {order.paymentStatus.replaceAll("_", " ")}
                    </td>
                    <td className="p-3">
                      {new Date(order.createdAt).toLocaleDateString("en-IN")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-700 bg-slate-900 p-5">
        <h2 className="mb-4 text-lg font-semibold text-white">
          Ledger transaction history
        </h2>

        {data.ledger.length === 0 ? (
          <p className="py-6 text-center text-slate-400">
            No ledger entries recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-700 text-slate-400">
                  <th className="p-3">Date</th>
                  <th className="p-3">Transaction</th>
                  <th className="p-3">Description</th>
                  <th className="p-3">Order</th>
                  <th className="p-3">Amount</th>
                </tr>
              </thead>
              <tbody>
                {data.ledger.map((entry) => (
                  <tr
                    key={entry.id}
                    className="border-b border-slate-800 text-slate-300"
                  >
                    <td className="p-3">
                      {new Date(entry.createdAt).toLocaleString("en-IN")}
                    </td>
                    <td className="p-3 font-medium text-white">
                      {entry.entryType.replaceAll("_", " ")}
                    </td>
                    <td className="p-3">
                      {entry.description || "—"}
                    </td>
                    <td className="p-3">
                      {entry.order?.orderNumber || "—"}
                    </td>
                    <td className="p-3 font-semibold">
                      {money(entry.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
