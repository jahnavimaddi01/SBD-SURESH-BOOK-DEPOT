
"use client";

import { useEffect, useState } from "react";

type Customer = {
  id: string;
  name: string;
  phone?: string | null;
  outstanding?: number;
};

type Payment = {
  id: string;
  amount: number | string;
  method: string;
  verificationStatus: string;
  transactionReference?: string | null;
  chequeNumber?: string | null;
  chequeClearedAt?: string | null;
  chequeBouncedAt?: string | null;
  createdAt: string;
  customer?: {
    id: string;
    name: string;
    phone?: string | null;
  } | null;
};

const methods = [
  "CASH",
  "UPI",
  "BANK_TRANSFER",
  "CHEQUE",
  "CARD",
];

export default function SblPaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [method, setMethod] = useState("CASH");
  const [amount, setAmount] = useState("");
  const [transactionReference, setTransactionReference] = useState("");
  const [chequeNumber, setChequeNumber] = useState("");
  const [chequeDate, setChequeDate] = useState("");
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/sbl/payments");
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load payments.");
      }

      setPayments(data.payments || []);
      setCustomers(data.customers || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load payments."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function recordPayment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/sbl/payments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customerId,
          method,
          amount: Number(amount),
          transactionReference: transactionReference.trim() || undefined,
          chequeNumber: chequeNumber.trim() || undefined,
          chequeDate: chequeDate || undefined,
          notes: notes.trim() || undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to record payment.");
      }

      setMessage(data.message || "Payment recorded.");
      setCustomerId("");
      setAmount("");
      setTransactionReference("");
      setChequeNumber("");
      setChequeDate("");
      setNotes("");

      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to record payment."
      );
    } finally {
      setSaving(false);
    }
  }

  async function paymentAction(
    paymentId: string,
    action: "verify" | "clear-cheque" | "bounce-cheque"
  ) {
    const confirmation =
      action === "bounce-cheque"
        ? "Confirm that this cheque has bounced at the bank?"
        : action === "clear-cheque"
          ? "Confirm that the bank has cleared this cheque?"
          : "Verify this payment and allocate it to outstanding orders?";

    if (!window.confirm(confirmation)) return;

    setActionId(paymentId);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `/api/sbl/payments/${paymentId}/${action}`,
        { method: "POST" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Payment action failed.");
      }

      setMessage(data.message || "Payment updated successfully.");
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Payment action failed."
      );
    } finally {
      setActionId("");
    }
  }

  const totalPending = payments
    .filter((payment) => payment.verificationStatus === "PENDING")
    .reduce((sum, payment) => sum + Number(payment.amount), 0);

  const totalVerified = payments
    .filter((payment) => payment.verificationStatus === "VERIFIED")
    .reduce((sum, payment) => sum + Number(payment.amount), 0);

  function money(value: number | string) {
    return `₹${Number(value).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold text-white">
          SBL Payments & Udhaar
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Record wholesale customer payments and manage cheque verification.
        </p>
      </div>

      {message && (
        <div className="rounded-lg border border-emerald-700 bg-emerald-950/40 p-3 text-sm text-emerald-300">
          {message}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-700 bg-red-950/40 p-3 text-sm text-red-300">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-700 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">Verified payments recorded</p>
          <p className="mt-2 text-2xl font-bold text-emerald-400">
            {money(totalVerified)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-700 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">Pending verification</p>
          <p className="mt-2 text-2xl font-bold text-amber-400">
            {money(totalPending)}
          </p>
        </div>
      </div>

      <section className="rounded-xl border border-slate-700 bg-slate-900 p-5">
        <h2 className="mb-4 text-lg font-semibold text-white">
          Record customer payment
        </h2>

        <form onSubmit={recordPayment} className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm text-slate-300">
              Wholesale customer
            </label>
            <select
              required
              value={customerId}
              onChange={(event) => setCustomerId(event.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white"
            >
              <option value="">Select customer</option>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.name}
                  {customer.phone ? ` - ${customer.phone}` : ""}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm text-slate-300">
              Payment method
            </label>
            <select
              value={method}
              onChange={(event) => setMethod(event.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white"
            >
              {methods.map((item) => (
                <option key={item} value={item}>
                  {item.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm text-slate-300">
              Amount (₹)
            </label>
            <input
              required
              type="number"
              min="0.01"
              max="100000000"
              step="0.01"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="Enter amount"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white"
            />
          </div>

          {method === "UPI" && (
            <div>
              <label className="mb-1 block text-sm text-slate-300">
                UPI transaction reference
              </label>
              <input
                required
                value={transactionReference}
                onChange={(event) =>
                  setTransactionReference(event.target.value)
                }
                className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white"
                placeholder="Enter UPI reference"
              />
            </div>
          )}

          {method === "CHEQUE" && (
            <>
              <div>
                <label className="mb-1 block text-sm text-slate-300">
                  Cheque number
                </label>
                <input
                  required
                  value={chequeNumber}
                  onChange={(event) => setChequeNumber(event.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white"
                  placeholder="Enter cheque number"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm text-slate-300">
                  Cheque date
                </label>
                <input
                  required
                  type="date"
                  value={chequeDate}
                  onChange={(event) => setChequeDate(event.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white"
                />
              </div>
            </>
          )}

          <div className="md:col-span-2">
            <label className="mb-1 block text-sm text-slate-300">
              Notes (optional)
            </label>
            <textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              rows={2}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white"
              placeholder="Payment details or remarks"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={saving || loading || customers.length === 0}
              className="rounded-lg bg-blue-600 px-5 py-3 font-medium text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Recording..." : "Record payment"}
            </button>
          </div>
        </form>

        <p className="mt-3 text-xs text-slate-400">
          Payments remain pending until verified. Cheques must first be
          confirmed as cleared by the bank.
        </p>
      </section>

      <section className="rounded-xl border border-slate-700 bg-slate-900 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-white">
            Payment history
          </h2>
          <button
            onClick={loadData}
            className="rounded-lg border border-slate-600 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <p className="py-8 text-center text-slate-400">
            Loading payments...
          </p>
        ) : payments.length === 0 ? (
          <p className="py-8 text-center text-slate-400">
            No payments recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-700 text-slate-400">
                  <th className="p-3">Customer</th>
                  <th className="p-3">Method</th>
                  <th className="p-3">Amount</th>
                  <th className="p-3">Reference / Cheque</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Date</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>

              <tbody>
                {payments.map((payment) => {
                  const isCheque = payment.method === "CHEQUE";
                  const isPending =
                    payment.verificationStatus === "PENDING";
                  const isBounced = Boolean(payment.chequeBouncedAt);
                  const isCleared = Boolean(payment.chequeClearedAt);

                  return (
                    <tr
                      key={payment.id}
                      className="border-b border-slate-800 text-slate-300"
                    >
                      <td className="p-3 font-medium text-white">
                        {payment.customer?.name || "Customer"}
                      </td>
                      <td className="p-3">
                        {payment.method.replaceAll("_", " ")}
                      </td>
                      <td className="p-3 font-semibold">
                        {money(payment.amount)}
                      </td>
                      <td className="p-3">
                        {payment.transactionReference ||
                          payment.chequeNumber ||
                          "—"}
                      </td>
                      <td className="p-3">
                        {isBounced ? (
                          <span className="text-red-400">BOUNCED</span>
                        ) : payment.verificationStatus === "VERIFIED" ? (
                          <span className="text-emerald-400">VERIFIED</span>
                        ) : (
                          <span className="text-amber-400">PENDING</span>
                        )}
                        {isCheque && isCleared && !isBounced && (
                          <div className="text-xs text-emerald-400">
                            Bank cleared
                          </div>
                        )}
                      </td>
                      <td className="p-3">
                        {new Date(payment.createdAt).toLocaleDateString(
                          "en-IN"
                        )}
                      </td>
                      <td className="p-3">
                        <div className="flex flex-wrap gap-2">
                          {isPending && isCheque && !isCleared && !isBounced && (
                            <button
                              disabled={actionId === payment.id}
                              onClick={() =>
                                paymentAction(payment.id, "clear-cheque")
                              }
                              className="rounded bg-amber-700 px-3 py-1.5 text-xs text-white disabled:opacity-50"
                            >
                              Clear cheque
                            </button>
                          )}

                          {isPending &&
                            (!isCheque || isCleared) &&
                            !isBounced && (
                              <button
                                disabled={actionId === payment.id}
                                onClick={() =>
                                  paymentAction(payment.id, "verify")
                                }
                                className="rounded bg-emerald-700 px-3 py-1.5 text-xs text-white disabled:opacity-50"
                              >
                                Verify
                              </button>
                            )}

                          {isCheque && !isBounced && (
                            <button
                              disabled={actionId === payment.id}
                              onClick={() =>
                                paymentAction(payment.id, "bounce-cheque")
                              }
                              className="rounded bg-red-800 px-3 py-1.5 text-xs text-white disabled:opacity-50"
                            >
                              Mark bounced
                            </button>
                          )}

                          {actionId === payment.id && (
                            <span className="text-xs text-slate-400">
                              Processing...
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
