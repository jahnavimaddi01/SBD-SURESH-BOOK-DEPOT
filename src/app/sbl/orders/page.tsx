
"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

type OrderItem = {
  id: string;
  bookTitle: string;
  author?: string | null;
  publisher?: string | null;
  edition?: string | null;
  quantity: number;
  unitPrice: number | string;
  discountAmount: number | string;
  taxableAmount: number | string;
  cgstAmount: number | string;
  sgstAmount: number | string;
  igstAmount: number | string;
  totalAmount: number | string;
};

type Customer = {
  id: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  billingAddress?: string | null;
};

type PaymentAllocation = {
  id: string;
  amount: number | string;
  payment?: {
    method: string;
    transactionReference?: string | null;
    verifiedAt?: string | null;
  };
};

type Parcel = {
  id: string;
  parcelNumber: number;
  status: string;
  trackingNumber?: string | null;
  deliveryMethod: string;
};

type Order = {
  id: string;
  orderNumber: string;
  invoiceNumber?: string | null;
  status: string;
  paymentStatus: string;
  paymentArrangement?: string | null;
  customer?: Customer | null;
  customerName?: string | null;
  customerPhone?: string | null;
  customerEmail?: string | null;
  items: OrderItem[];
  paymentAllocations?: PaymentAllocation[];
  parcels?: Parcel[];
  subtotal: number | string;
  discountAmount: number | string;
  taxableAmount: number | string;
  taxAmount: number | string;
  totalAmount: number | string;
  notes?: string | null;
  createdAt: string;
};

function money(value: number | string | null | undefined) {
  return Number(value || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  });
}

function readable(value?: string | null) {
  return value
    ? value.replaceAll("_", " ")
    : "—";
}

export default function SBLOrderDetailsPage() {
  const params = useParams<{ orderId: string }>();
  const router = useRouter();
  const orderId = params.orderId;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [saving, setSaving] = useState(false);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `/api/sbl/orders/${orderId}`,
        { cache: "no-store" }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to load order."
        );
      }

      const data = result.data ?? result.order ?? result;

      if (!data || !Array.isArray(data.items)) {
        throw new Error("Invalid order response.");
      }

      setOrder(data);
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
    loadOrder();
  }, [loadOrder]);

  async function cancelDraftOrder() {
    if (!cancelReason.trim()) {
      setError("Enter a cancellation reason.");
      return;
    }

    if (
      !window.confirm(
        "Are you sure you want to cancel this draft order?"
      )
    ) {
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `/api/sbl/orders/${orderId}/cancel`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            reason: cancelReason.trim(),
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to cancel order."
        );
      }

      setMessage("Draft order cancelled successfully.");
      setCancelReason("");
      await loadOrder();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to cancel order."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="p-6 text-gray-600">
        Loading order details...
      </main>
    );
  }

  if (!order) {
    return (
      <main className="space-y-4 p-6">
        <button
          onClick={() => router.push("/sbl/orders")}
          className="text-sm text-blue-700 hover:underline"
        >
          ← Back to Orders
        </button>

        <p className="text-red-600">
          {error || "Order not found."}
        </p>
      </main>
    );
  }

  const customerName =
    order.customer?.name ||
    order.customerName ||
    "Walk-in Customer";

  const customerPhone =
    order.customer?.phone ||
    order.customerPhone ||
    "—";

  const customerEmail =
    order.customer?.email ||
    order.customerEmail ||
    "—";

  const allocations = order.paymentAllocations || [];
  const parcels = order.parcels || [];

  const totalAllocated = allocations.reduce(
    (sum, allocation) =>
      sum + Number(allocation.amount || 0),
    0
  );

  const balance = Math.max(
    0,
    Number(order.totalAmount) - totalAllocated
  );

  return (
    <main className="space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <button
            onClick={() => router.push("/sbl/orders")}
            className="mb-3 text-sm text-blue-700 hover:underline"
          >
            ← Back to SBL Orders
          </button>

          <h1 className="text-2xl font-bold text-gray-900">
            Order Details
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Order #{order.orderNumber}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() =>
              router.push(
                `/sbl/orders/${orderId}/parcels`
              )
            }
            className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
          >
            Manage Parcels
          </button>

          <button
            onClick={loadOrder}
            disabled={loading}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Refresh
          </button>
        </div>
      </div>

      {message && (
        <div className="rounded-lg border border-green-300 bg-green-50 p-3 text-sm text-green-800">
          {message}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">
            Order Status
          </p>
          <p className="mt-2 text-lg font-bold text-gray-900">
            {readable(order.status)}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">
            Payment Status
          </p>
          <p className="mt-2 text-lg font-bold text-gray-900">
            {readable(order.paymentStatus)}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">
            Order Total
          </p>
          <p className="mt-2 text-lg font-bold text-gray-900">
            {money(order.totalAmount)}
          </p>
        </div>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-gray-900">
          Customer Information
        </h2>

        <div className="grid gap-4 text-sm md:grid-cols-2">
          <div>
            <p className="text-gray-500">Customer Name</p>
            <p className="mt-1 font-medium text-gray-900">
              {customerName}
            </p>
          </div>

          <div>
            <p className="text-gray-500">Phone</p>
            <p className="mt-1 font-medium text-gray-900">
              {customerPhone}
            </p>
          </div>

          <div>
            <p className="text-gray-500">Email</p>
            <p className="mt-1 font-medium text-gray-900">
              {customerEmail}
            </p>
          </div>

          <div>
            <p className="text-gray-500">Payment Arrangement</p>
            <p className="mt-1 font-medium text-gray-900">
              {readable(order.paymentArrangement)}
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-gray-900">
          Ordered Books
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b bg-gray-50 text-gray-600">
                <th className="p-3">Book</th>
                <th className="p-3">Quantity</th>
                <th className="p-3">Unit Price</th>
                <th className="p-3">Discount</th>
                <th className="p-3">Total</th>
              </tr>
            </thead>

            <tbody>
              {order.items.map((item) => (
                <tr
                  key={item.id}
                  className="border-b text-gray-800"
                >
                  <td className="p-3">
                    <p className="font-medium">
                      {item.bookTitle}
                    </p>
                    {item.author && (
                      <p className="text-xs text-gray-500">
                        {item.author}
                      </p>
                    )}
                    {item.publisher && (
                      <p className="text-xs text-gray-500">
                        {item.publisher}
                      </p>
                    )}
                    {item.edition && (
                      <p className="text-xs text-gray-500">
                        {item.edition}
                      </p>
                    )}
                  </td>

                  <td className="p-3">{item.quantity}</td>

                  <td className="p-3">
                    {money(item.unitPrice)}
                  </td>

                  <td className="p-3">
                    {money(item.discountAmount)}
                  </td>

                  <td className="p-3 font-medium">
                    {money(item.totalAmount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-gray-900">
          Order Financial Summary
        </h2>

        <div className="ml-auto max-w-sm space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-500">Subtotal</span>
            <span className="font-medium text-gray-900">
              {money(order.subtotal)}
            </span>
          </div>

          <div className="flex justify-between">
            <span className="text-gray-500">Discount</span>
            <span className="font-medium text-gray-900">
              {money(order.discountAmount)}
            </span>
          </div>

          <div className="flex justify-between">
            <span className="text-gray-500">Taxable Amount</span>
            <span className="font-medium text-gray-900">
              {money(order.taxableAmount)}
            </span>
          </div>

          <div className="flex justify-between">
            <span className="text-gray-500">Tax</span>
            <span className="font-medium text-gray-900">
              {money(order.taxAmount)}
            </span>
          </div>

          <div className="flex justify-between border-t pt-3 text-base">
            <span className="font-semibold text-gray-900">
              Order Total
            </span>
            <span className="font-bold text-gray-900">
              {money(order.totalAmount)}
            </span>
          </div>

          <div className="flex justify-between">
            <span className="text-gray-500">
              Allocated Payments
            </span>
            <span className="font-medium text-green-700">
              {money(totalAllocated)}
            </span>
          </div>

          <div className="flex justify-between">
            <span className="text-gray-500">
              Remaining Amount
            </span>
            <span className="font-bold text-red-700">
              {money(balance)}
            </span>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-gray-900">
          Payment Allocations
        </h2>

        {allocations.length === 0 ? (
          <p className="text-sm text-gray-500">
            No payments allocated to this order yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b bg-gray-50 text-gray-600">
                  <th className="p-3">Payment Method</th>
                  <th className="p-3">Reference</th>
                  <th className="p-3">Verified Date</th>
                  <th className="p-3">Allocated Amount</th>
                </tr>
              </thead>

              <tbody>
                {allocations.map((allocation) => (
                  <tr
                    key={allocation.id}
                    className="border-b text-gray-800"
                  >
                    <td className="p-3">
                      {readable(allocation.payment?.method)}
                    </td>

                    <td className="p-3">
                      {allocation.payment?.transactionReference ||
                        "—"}
                    </td>

                    <td className="p-3">
                      {allocation.payment?.verifiedAt
                        ? new Date(
                            allocation.payment.verifiedAt
                          ).toLocaleDateString("en-IN")
                        : "—"}
                    </td>

                    <td className="p-3 font-medium">
                      {money(allocation.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-gray-900">
            Parcels
          </h2>

          <button
            onClick={() =>
              router.push(
                `/sbl/orders/${orderId}/parcels`
              )
            }
            className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
          >
            Manage Parcels
          </button>
        </div>

        {parcels.length === 0 ? (
          <p className="text-sm text-gray-500">
            No parcels are currently recorded. Open Manage
            Parcels to create the first parcel.
          </p>
        ) : (
          <div className="space-y-3">
            {parcels.map((parcel) => (
              <div
                key={parcel.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 p-4"
              >
                <div>
                  <p className="font-semibold text-gray-900">
                    Parcel #{parcel.parcelNumber}
                  </p>
                  <p className="text-sm text-gray-500">
                    {readable(parcel.deliveryMethod)}
                  </p>
                  {parcel.trackingNumber && (
                    <p className="text-sm text-gray-600">
                      Tracking: {parcel.trackingNumber}
                    </p>
                  )}
                </div>

                <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700">
                  {readable(parcel.status)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {order.notes && (
        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="mb-2 text-lg font-semibold text-gray-900">
            Order Notes
          </h2>
          <p className="whitespace-pre-wrap text-sm text-gray-700">
            {order.notes}
          </p>
        </section>
      )}

      {order.status === "DRAFT" && (
        <section className="rounded-xl border border-red-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 text-lg font-semibold text-red-700">
            Cancel Draft Order
          </h2>

          <p className="mb-3 text-sm text-gray-600">
            Only draft orders can be cancelled using this
            action. Enter a reason for the audit record.
          </p>

          <textarea
            value={cancelReason}
            onChange={(event) =>
              setCancelReason(event.target.value)
            }
            rows={3}
            placeholder="Enter cancellation reason"
            className="w-full rounded-lg border border-gray-300 p-3 text-sm text-gray-900"
          />

          <button
            onClick={cancelDraftOrder}
            disabled={saving}
            className="mt-3 rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-50"
          >
            {saving ? "Cancelling..." : "Cancel Draft Order"}
          </button>
        </section>
      )}
    </main>
  );
}
