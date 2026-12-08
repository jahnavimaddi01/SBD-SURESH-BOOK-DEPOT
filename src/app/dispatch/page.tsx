"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Truck,
  Package,
  RefreshCw,
  MapPin,
  Phone,
  User,
  Plus,
  CheckCircle2,
  Clock3,
  AlertCircle,
} from "lucide-react";

type ParcelItem = {
  orderItemId: string;
  quantity: number;
  orderItem: { bookTitle: string };
};

type Parcel = {
  id: string;
  parcelNumber: number;
  deliveryMethod: string;
  status: string;
  carrierName: string | null;
  trackingNumber: string | null;
  trackingCode: string;
  estimatedDelivery: string | null;
  items: ParcelItem[];
};

type OrderItem = {
  id: string;
  bookTitle: string;
  quantity: number;
};

type DispatchOrder = {
  id: string;
  orderNumber: string;
  invoiceNumber: string | null;
  customerName: string | null;
  customerPhone: string | null;
  deliveryAddress: string | null;
  createdAt: string;
  status: string;
  items: OrderItem[];
  parcels: Parcel[];
};

const nextStatus: Record<string, string> = {
  PACKED: "DISPATCHED",
  DISPATCHED: "IN_TRANSIT",
  IN_TRANSIT: "OUT_FOR_DELIVERY",
  OUT_FOR_DELIVERY: "DELIVERED",
};

const statusLabel: Record<string, string> = {
  PACKED: "Packed",
  DISPATCHED: "Dispatched",
  IN_TRANSIT: "In transit",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  DELIVERY_FAILED: "Delivery failed",
  RETURNED: "Returned",
  CANCELLED: "Cancelled",
};

const methodLabel: Record<string, string> = {
  INDIA_POST: "India Post",
  APSRTC: "APSRTC",
  SHOP_PICKUP: "Shop pickup",
};

function remainingQuantity(order: DispatchOrder, item: OrderItem) {
  const packed = order.parcels
    .filter((parcel) => !["CANCELLED", "DELIVERY_FAILED", "RETURNED"].includes(parcel.status))
    .flatMap((parcel) => parcel.items)
    .filter((parcelItem) => parcelItem.orderItemId === item.id)
    .reduce((sum, parcelItem) => sum + parcelItem.quantity, 0);

  return Math.max(0, item.quantity - packed);
}

export default function DispatchPage() {
  const [orders, setOrders] = useState<DispatchOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [activeOrder, setActiveOrder] = useState<string | null>(null);
  const [method, setMethod] = useState("INDIA_POST");
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState(false);
  const [carrierValues, setCarrierValues] = useState<Record<string, string>>({});
  const [trackingValues, setTrackingValues] = useState<Record<string, string>>({});

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/dispatch", { cache: "no-store" });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load dispatch orders.");
      }

      setOrders(data.orders);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load dispatch orders.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  function openParcelForm(order: DispatchOrder) {
    const initial: Record<string, number> = {};
    order.items.forEach((item) => {
      initial[item.id] = 0;
    });
    setQuantities(initial);
    setMethod("INDIA_POST");
    setActiveOrder(order.id);
    setMessage("");
  }

  async function createParcel(order: DispatchOrder) {
    const items = order.items
      .map((item) => ({
        orderItemId: item.id,
        quantity: Number(quantities[item.id] || 0),
      }))
      .filter((item) => item.quantity > 0);

    if (items.length === 0) {
      setError("Enter a quantity for at least one book.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`/api/dispatch/${order.id}/parcels`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deliveryMethod: method, items }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not create parcel.");
      }

      setMessage(`Parcel ${data.parcel.parcelNumber} created successfully.`);
      setActiveOrder(null);
      await loadOrders();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create parcel.");
    } finally {
      setSaving(false);
    }
  }

  async function updateParcel(parcel: Parcel, status: string) {
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`/api/dispatch/parcels/${parcel.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          carrierName: carrierValues[parcel.id] ?? parcel.carrierName ?? "",
          trackingNumber: trackingValues[parcel.id] ?? parcel.trackingNumber ?? "",
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not update parcel.");
      }

      setMessage(`Parcel ${parcel.parcelNumber}: ${statusLabel[status]}.`);
      await loadOrders();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update parcel.");
    } finally {
      setSaving(false);
    }
  }

  const totalOrders = orders.length;
  const totalParcels = orders.reduce((sum, order) => sum + order.parcels.length, 0);
  const awaitingPacking = orders.filter((order) =>
    order.items.some((item) => remainingQuantity(order, item) > 0)
  ).length;
  const deliveredParcels = orders.reduce(
    (sum, order) => sum + order.parcels.filter((parcel) => parcel.status === "DELIVERED").length,
    0
  );

  return (
    <div className="space-y-6 p-4 md:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-blue-700">
            <Truck size={17} /> SBD RETAIL OPERATIONS
          </div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Dispatch</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage customer-requested deliveries for Suresh Book Depot.
          </p>
        </div>

        <button
          onClick={loadOrders}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Delivery bills", value: totalOrders, icon: Package },
          { label: "Total parcels", value: totalParcels, icon: Truck },
          { label: "Awaiting packing", value: awaitingPacking, icon: Clock3 },
          { label: "Delivered parcels", value: deliveredParcels, icon: CheckCircle2 },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-500">{card.label}</span>
                <Icon size={19} className="text-blue-600" />
              </div>
              <div className="mt-2 text-2xl font-bold text-slate-900">{card.value}</div>
            </div>
          );
        })}
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {message && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {message}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-slate-500">
          Loading SBD delivery bills...
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Package size={34} className="mx-auto text-slate-400" />
          <h2 className="mt-3 font-semibold text-slate-800">No pending delivery bills</h2>
          <p className="mt-1 text-sm text-slate-500">
            Bills will appear here only when the customer requests delivery at POS.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => {
            const remaining = order.items.reduce(
              (sum, item) => sum + remainingQuantity(order, item),
              0
            );

            return (
              <section key={order.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 bg-slate-50 p-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-bold text-slate-900">
                        {order.invoiceNumber || order.orderNumber}
                      </h2>
                      <span className="rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-700">
                        SBD Delivery
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Order: {order.orderNumber} · {new Date(order.createdAt).toLocaleString("en-IN")}
                    </p>
                  </div>

                  {remaining > 0 && (
                    <button
                      onClick={() => openParcelForm(order)}
                      className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-800"
                    >
                      <Plus size={16} /> Create parcel
                    </button>
                  )}
                </div>

                <div className="grid gap-4 p-4 lg:grid-cols-2">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                      <User size={16} className="text-slate-400" /> Customer details
                    </div>
                    <p className="text-sm text-slate-700">{order.customerName || "Customer name not provided"}</p>

                    {order.customerPhone && (
                      <p className="flex items-center gap-2 text-sm text-slate-600">
                        <Phone size={15} /> {order.customerPhone}
                      </p>
                    )}

                    <p className="flex items-start gap-2 text-sm text-slate-600">
                      <MapPin size={15} className="mt-0.5 shrink-0" />
                      {order.deliveryAddress || "Delivery address not provided"}
                    </p>

                    <div className="border-t border-slate-100 pt-3">
                      <p className="mb-2 text-sm font-semibold text-slate-800">Books in this bill</p>
                      <div className="space-y-2">
                        {order.items.map((item) => (
                          <div key={item.id} className="flex justify-between gap-3 text-sm">
                            <span className="text-slate-700">{item.bookTitle}</span>
                            <span className="shrink-0 font-medium text-slate-900">
                              {item.quantity} total
                            </span>
                          </div>
                        ))}
                      </div>
                      <p className="mt-3 text-xs font-semibold text-blue-700">
                        {remaining} book(s) remaining to be packed
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-slate-800">Parcels</p>
                      <span className="text-xs text-slate-500">{order.parcels.length} created</span>
                    </div>

                    {order.parcels.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-slate-200 p-5 text-center text-sm text-slate-500">
                        No parcel created yet.
                      </div>
                    ) : (
                      order.parcels.map((parcel) => {
                        const next = nextStatus[parcel.status];

                        return (
                          <div key={parcel.id} className="rounded-lg border border-slate-200 p-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="font-semibold text-slate-800">
                                Parcel #{parcel.parcelNumber}
                              </p>
                              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                parcel.status === "DELIVERED"
                                  ? "bg-green-100 text-green-700"
                                  : parcel.status === "DELIVERY_FAILED"
                                    ? "bg-red-100 text-red-700"
                                    : "bg-amber-100 text-amber-700"
                              }`}>
                                {statusLabel[parcel.status] || parcel.status}
                              </span>
                            </div>

                            <p className="mt-2 text-xs text-slate-500">
                              {methodLabel[parcel.deliveryMethod] || parcel.deliveryMethod}
                            </p>

                            <div className="mt-2 space-y-1">
                              {parcel.items.map((item, index) => (
                                <p key={`${parcel.id}-${index}`} className="text-xs text-slate-600">
                                  {item.orderItem.bookTitle} × {item.quantity}
                                </p>
                              ))}
                            </div>

                            <div className="mt-3 grid gap-2 sm:grid-cols-2">
                              <input
                                value={carrierValues[parcel.id] ?? parcel.carrierName ?? ""}
                                onChange={(event) => setCarrierValues((old) => ({
                                  ...old,
                                  [parcel.id]: event.target.value,
                                }))}
                                placeholder="Carrier name"
                                className="min-w-0 rounded-md border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-500"
                              />
                              <input
                                value={trackingValues[parcel.id] ?? parcel.trackingNumber ?? ""}
                                onChange={(event) => setTrackingValues((old) => ({
                                  ...old,
                                  [parcel.id]: event.target.value,
                                }))}
                                placeholder="Tracking number"
                                className="min-w-0 rounded-md border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-500"
                              />
                            </div>

                            <p className="mt-2 break-all text-xs text-slate-400">
                              Tracking code: {parcel.trackingCode}
                            </p>

                            {next && (
                              <button
                                onClick={() => updateParcel(parcel, next)}
                                disabled={saving}
                                className="mt-3 w-full rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
                              >
                                Mark as {statusLabel[next]}
                              </button>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {activeOrder === order.id && (
                  <div className="border-t border-blue-100 bg-blue-50/50 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-semibold text-slate-900">Create a new parcel</h3>
                      <button
                        onClick={() => setActiveOrder(null)}
                        className="text-sm text-slate-500 hover:text-slate-800"
                      >
                        Cancel
                      </button>
                    </div>

                    <label className="mt-3 block text-xs font-semibold text-slate-600">
                      Delivery method
                    </label>
                    <select
                      value={method}
                      onChange={(event) => setMethod(event.target.value)}
                      className="mt-1 w-full max-w-sm rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    >
                      <option value="INDIA_POST">India Post</option>
                      <option value="APSRTC">APSRTC</option>
                      <option value="SHOP_PICKUP">Shop pickup</option>
                    </select>

                    <div className="mt-4 space-y-2">
                      {order.items.map((item) => {
                        const remainingForItem = remainingQuantity(order, item);

                        return (
                          <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3">
                            <div>
                              <p className="text-sm font-medium text-slate-800">{item.bookTitle}</p>
                              <p className="text-xs text-slate-500">
                                {remainingForItem} available to pack
                              </p>
                            </div>
                            <input
                              type="number"
                              min="0"
                              max={remainingForItem}
                              value={quantities[item.id] ?? 0}
                              disabled={remainingForItem === 0}
                              onChange={(event) => {
                                const value = Math.max(
                                  0,
                                  Math.min(remainingForItem, Number(event.target.value) || 0)
                                );
                                setQuantities((old) => ({ ...old, [item.id]: value }));
                              }}
                              className="w-24 rounded-lg border border-slate-200 px-3 py-2 text-sm"
                            />
                          </div>
                        );
                      })}
                    </div>

                    <button
                      onClick={() => createParcel(order)}
                      disabled={saving}
                      className="mt-4 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                    >
                      {saving ? "Creating..." : "Create parcel"}
                    </button>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      <div className="rounded-lg border border-blue-100 bg-blue-50 p-3 text-xs text-blue-800">
        <strong>Stock safety:</strong> Dispatch only manages packing and delivery. Stock is not deducted again here.
      </div>
    </div>
  );
}
