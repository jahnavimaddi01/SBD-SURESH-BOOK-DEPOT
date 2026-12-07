
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Package,
  UserRound,
  CreditCard,
  ReceiptText,
  RefreshCw,
  XCircle,
} from "lucide-react";

type OrderData = {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  channel: string;
  createdAt: string;
  updatedAt: string;
  notes: string | null;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  paidAmount: number;
  outstanding: number;
  customer: {
    id: string;
    name: string;
    phone: string | null;
    email: string | null;
    billingAddress: string | null;
    gstin: string | null;
    creditLimit: number;
  } | null;
  items: {
    id: string;
    bookId: string;
    title: string;
    author: string | null;
    publisher: string | null;
    edition: string | null;
    isbn: string | null;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }[];
  payments: {
    paymentId: string;
    method: string;
    allocatedAmount: number;
    paymentAmount: number;
    transactionReference: string | null;
    chequeNumber: string | null;
    chequeClearedAt: string | null;
    paymentDate: string;
  }[];
};

function money(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}

function date(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function SblOrderDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const orderId = params.orderId as string;

  const [order, setOrder] = useState<OrderData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reason, setReason] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [cancelMessage, setCancelMessage] = useState("");

  const loadOrder = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `/api/sbl/orders/${encodeURIComponent(orderId)}`,
        { cache: "no-store" }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to load order.");
      }

      setOrder(result.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load order."
      );
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    if (orderId) {
      loadOrder();
    }
  }, [orderId, loadOrder]);

  async function cancelOrder() {
    if (!reason.trim()) {
      setCancelMessage("Enter a cancellation reason.");
      return;
    }

    if (
      !window.confirm(
        "Are you sure you want to cancel this draft order?"
      )
    ) {
      return;
    }

    try {
      setCancelling(true);
      setCancelMessage("");

      const response = await fetch(
        `/api/sbl/orders/${encodeURIComponent(orderId)}/cancel`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            reason: reason.trim(),
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to cancel order."
        );
      }

      setCancelMessage("Order cancelled successfully.");
      setReason("");
      await loadOrder();
      router.refresh();
    } catch (err) {
      setCancelMessage(
        err instanceof Error
          ? err.message
          : "Unable to cancel order."
      );
    } finally {
      setCancelling(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-slate-400">
        <RefreshCw className="mr-2 h-5 w-5 animate-spin" />
        Loading order details...
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="space-y-4 p-6">
        <Link
          href="/sbl/orders"
          className="inline-flex items-center gap-2 text-sm text-blue-400"
        >
          <ArrowLeft size={16} />
          Back to SBL Orders
        </Link>

        <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-5 text-red-400">
          {error || "Order not found."}
        </div>

        <button
          onClick={loadOrder}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/sbl/orders"
            className="mb-3 inline-flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300"
          >
            <ArrowLeft size={16} />
            Back to SBL Orders
          </Link>

          <h1 className="text-2xl font-bold text-white">
            {order.orderNumber}
          </h1>

          <p className="mt-1 text-sm text-slate-400">
            Created {date(order.createdAt)}
          </p>
        </div>

        <button
          onClick={loadOrder}
          className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Order Total", value: money(order.totalAmount) },
          { label: "Paid Amount", value: money(order.paidAmount) },
          { label: "Outstanding", value: money(order.outstanding) },
          { label: "Items", value: String(order.items.length) },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-slate-800 bg-slate-900 p-5"
          >
            <p className="text-sm text-slate-400">{item.label}</p>
            <p className="mt-2 text-xl font-bold text-white">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <section className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <div className="mb-4 flex items-center gap-2">
            <UserRound className="text-blue-400" size={20} />
            <h2 className="font-semibold text-white">
              Wholesale Customer
            </h2>
          </div>

          {order.customer ? (
            <div className="space-y-3 text-sm">
              <p className="text-lg font-semibold text-white">
                {order.customer.name}
              </p>
              <p className="text-slate-300">
                Phone: {order.customer.phone || "—"}
              </p>
              <p className="text-slate-300">
                Email: {order.customer.email || "—"}
              </p>
              <p className="text-slate-300">
                GSTIN: {order.customer.gstin || "—"}
              </p>
              <p className="text-slate-300">
                Address: {order.customer.billingAddress || "—"}
              </p>
              <p className="text-slate-300">
                Credit Limit: {money(order.customer.creditLimit)}
              </p>

              <Link
                href={`/sbl/customers/${order.customer.id}/ledger`}
                className="inline-flex rounded-lg bg-blue-600/15 px-3 py-2 font-medium text-blue-400 hover:bg-blue-600/25"
              >
                View Customer Ledger
              </Link>
            </div>
          ) : (
            <p className="text-sm text-slate-400">
              No customer linked to this order.
            </p>
          )}
        </section>

        <section className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <div className="mb-4 flex items-center gap-2">
            <ReceiptText className="text-purple-400" size={20} />
            <h2 className="font-semibold text-white">
              Order Information
            </h2>
          </div>

          <div className="space-y-3 text-sm">
            <p className="flex justify-between gap-3">
              <span className="text-slate-400">Order Status</span>
              <span className="font-medium text-white">
                {order.status}
              </span>
            </p>
            <p className="flex justify-between gap-3">
              <span className="text-slate-400">Payment Status</span>
              <span className="font-medium text-white">
                {order.paymentStatus}
              </span>
            </p>
            <p className="flex justify-between gap-3">
              <span className="text-slate-400">Order Channel</span>
              <span className="text-white">{order.channel}</span>
            </p>
            <p className="flex justify-between gap-3">
              <span className="text-slate-400">Subtotal</span>
              <span className="text-white">{money(order.subtotal)}</span>
            </p>
            <p className="flex justify-between gap-3">
              <span className="text-slate-400">Tax</span>
              <span className="text-white">{money(order.taxAmount)}</span>
            </p>
            <p className="flex justify-between gap-3 border-t border-slate-800 pt-3">
              <span className="font-semibold text-white">Total</span>
              <span className="font-bold text-white">
                {money(order.totalAmount)}
              </span>
            </p>
          </div>
        </section>
      </div>

      {order.status === "DRAFT" && (
        <section className="rounded-xl border border-red-500/20 bg-slate-900 p-5">
          <div className="mb-3 flex items-center gap-2">
            <XCircle className="text-red-400" size={20} />
            <h2 className="font-semibold text-white">
              Cancel Draft Order
            </h2>
          </div>

          <p className="mb-4 text-sm text-slate-400">
            Cancellation is available only for eligible draft orders.
            Verified payment allocations require separate review.
          </p>

          <textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Enter the reason for cancellation..."
            maxLength={500}
            rows={3}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm text-white outline-none focus:border-red-500"
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-500">
              {reason.length}/500 characters
            </span>

            <button
              onClick={cancelOrder}
              disabled={cancelling || !reason.trim()}
              className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <XCircle size={16} />
              {cancelling ? "Cancelling..." : "Cancel Draft Order"}
            </button>
          </div>

          {cancelMessage && (
            <p className="mt-3 text-sm text-slate-300">
              {cancelMessage}
            </p>
          )}
        </section>
      )}

      <section className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
        <div className="flex items-center gap-2 border-b border-slate-800 p-5">
          <Package className="text-blue-400" size={20} />
          <h2 className="font-semibold text-white">Books in This Order</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-950/60 text-slate-400">
              <tr>
                <th className="p-4">Book</th>
                <th className="p-4">ISBN</th>
                <th className="p-4 text-right">Quantity</th>
                <th className="p-4 text-right">Unit Price</th>
                <th className="p-4 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item) => (
                <tr
                  key={item.id}
                  className="border-t border-slate-800 text-slate-300"
                >
                  <td className="p-4">
                    <p className="font-medium text-white">
                      {item.title}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {[item.author, item.publisher, item.edition]
                        .filter(Boolean)
                        .join(" • ") || "Book details unavailable"}
                    </p>
                  </td>
                  <td className="p-4">{item.isbn || "—"}</td>
                  <td className="p-4 text-right">{item.quantity}</td>
                  <td className="p-4 text-right">
                    {money(item.unitPrice)}
                  </td>
                  <td className="p-4 text-right font-medium text-white">
                    {money(item.lineTotal)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
        <div className="flex items-center gap-2 border-b border-slate-800 p-5">
          <CreditCard className="text-emerald-400" size={20} />
          <h2 className="font-semibold text-white">
            Verified Payment Allocations
          </h2>
        </div>

        {order.payments.length === 0 ? (
          <p className="p-5 text-sm text-slate-400">
            No verified payments allocated to this order.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-950/60 text-slate-400">
                <tr>
                  <th className="p-4">Date</th>
                  <th className="p-4">Method</th>
                  <th className="p-4">Reference</th>
                  <th className="p-4 text-right">Allocated</th>
                </tr>
              </thead>
              <tbody>
                {order.payments.map((payment) => (
                  <tr
                    key={payment.paymentId}
                    className="border-t border-slate-800 text-slate-300"
                  >
                    <td className="p-4">{date(payment.paymentDate)}</td>
                    <td className="p-4">{payment.method}</td>
                    <td className="p-4">
                      {payment.transactionReference ||
                        payment.chequeNumber ||
                        "—"}
                    </td>
                    <td className="p-4 text-right font-medium text-emerald-400">
                      {money(payment.allocatedAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {order.notes && (
        <section className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <h2 className="mb-2 font-semibold text-white">Order Notes</h2>
          <p className="whitespace-pre-wrap text-sm text-slate-300">
            {order.notes}
          </p>
        </section>
      )}
    </div>
  );
}
