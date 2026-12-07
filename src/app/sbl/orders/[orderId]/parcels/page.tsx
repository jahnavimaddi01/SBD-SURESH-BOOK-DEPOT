
"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";

type OrderItem = {
  id: string;
  bookTitle: string;
  quantity: number;
};

type ParcelItem = {
  id: string;
  orderItemId: string;
  quantity: number;
  orderItem?: {
    bookTitle: string;
  };
};

type Parcel = {
  id: string;
  parcelNumber: number;
  deliveryMethod: string;
  status: string;
  trackingNumber: string | null;
  trackingCode: string;
  carrierName: string | null;
  deliveryNotes: string | null;
  items: ParcelItem[];
};

type Order = {
  id: string;
  orderNumber: string;
  status: string;
  items: OrderItem[];
};

export default function SBLParcelManagementPage() {
  const params = useParams<{ orderId: string }>();
  const orderId = params.orderId;

  const [order, setOrder] = useState<Order | null>(null);
  const [parcels, setParcels] = useState<Parcel[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [deliveryMethod, setDeliveryMethod] = useState("INDIA_POST");
  const [carrierName, setCarrierName] = useState("");
  const [deliveryNotes, setDeliveryNotes] = useState("");
  const [quantities, setQuantities] = useState<Record<string, number>>({});

  const [dispatchData, setDispatchData] = useState<
    Record<string, {
      trackingNumber: string;
      carrierName: string;
      estimatedDelivery: string;
    }>
  >({});

  const [statusNotes, setStatusNotes] = useState<Record<string, string>>({});

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [orderResponse, parcelResponse] = await Promise.all([
        fetch(`/api/sbl/orders/${orderId}`),
        fetch(`/api/sbl/orders/${orderId}/parcels`),
      ]);

      const orderResult = await orderResponse.json();
      const parcelResult = await parcelResponse.json();

      if (!orderResponse.ok) {
        throw new Error(orderResult.message || "Unable to load order.");
      }

      if (!parcelResponse.ok) {
        throw new Error(parcelResult.message || "Unable to load parcels.");
      }

      const orderData = orderResult.data ?? orderResult.order;
      const parcelData = parcelResult.data ?? parcelResult.parcels ?? [];

      if (!orderData || !Array.isArray(orderData.items)) {
        throw new Error("Invalid order response.");
      }

      if (!Array.isArray(parcelData)) {
        throw new Error("Invalid parcel response.");
      }

      setOrder(orderData);
      setParcels(parcelData);

      setQuantities((previous) => {
        const next = { ...previous };

        for (const item of orderData.items) {
          if (next[item.id] === undefined) {
            next[item.id] = 0;
          }
        }

        return next;
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load parcel information."
      );
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function getTrackingUrl(trackingCode: string) {
    const url = new URL("/track", window.location.origin);
    url.searchParams.set("code", trackingCode);
    return url.toString();
  }

  async function copyTrackingLink(trackingCode: string) {
    try {
      await navigator.clipboard.writeText(getTrackingUrl(trackingCode));
      setMessage("Customer tracking link copied successfully.");
      setError("");
    } catch {
      setError("Unable to copy the link. Please copy it manually.");
    }
  }

  function openTrackingLink(trackingCode: string) {
    window.open(getTrackingUrl(trackingCode), "_blank", "noopener,noreferrer");
  }

  function getPackedQuantity(orderItemId: string) {
    return parcels.reduce((total, parcel) => {
      return (
        total +
        parcel.items
          .filter((item) => item.orderItemId === orderItemId)
          .reduce((sum, item) => sum + item.quantity, 0)
      );
    }, 0);
  }

  function getRemainingQuantity(item: OrderItem) {
    return Math.max(0, item.quantity - getPackedQuantity(item.id));
  }

  async function createParcel() {
    if (!order) return;

    setMessage("");
    setError("");

    const selectedItems = order.items
      .map((item) => ({
        orderItemId: item.id,
        quantity: Number(quantities[item.id] || 0),
      }))
      .filter((item) => item.quantity > 0);

    if (selectedItems.length === 0) {
      setError("Enter a quantity for at least one book.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(`/api/sbl/orders/${orderId}/parcels`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deliveryMethod,
          carrierName,
          deliveryNotes,
          items: selectedItems,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to create parcel.");
      }

      setMessage("Parcel created and books packed successfully.");
      setQuantities({});
      setCarrierName("");
      setDeliveryNotes("");

      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to create parcel."
      );
    } finally {
      setSaving(false);
    }
  }

  async function dispatchParcel(parcel: Parcel) {
    setMessage("");
    setError("");

    const details = dispatchData[parcel.id] || {
      trackingNumber: "",
      carrierName: parcel.carrierName || "",
      estimatedDelivery: "",
    };

    if (
      parcel.deliveryMethod !== "SHOP_PICKUP" &&
      !details.trackingNumber.trim()
    ) {
      setError("Enter the tracking number before dispatch.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(`/api/sbl/parcels/${parcel.id}/dispatch`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deliveryMethod: parcel.deliveryMethod,
          trackingNumber: details.trackingNumber,
          carrierName: details.carrierName,
          estimatedDelivery: details.estimatedDelivery || null,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to dispatch parcel.");
      }

      setMessage("Parcel dispatched successfully.");
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to dispatch parcel."
      );
    } finally {
      setSaving(false);
    }
  }

  async function updateParcelStatus(parcel: Parcel, status: string) {
    setMessage("");
    setError("");
    setSaving(true);

    try {
      const response = await fetch(`/api/sbl/parcels/${parcel.id}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          deliveryNotes: statusNotes[parcel.id] || "",
          failureReason:
            status === "DELIVERY_FAILED"
              ? statusNotes[parcel.id] || ""
              : undefined,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to update status.");
      }

      setMessage("Parcel status updated successfully.");
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update parcel status."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <main className="p-6">Loading parcel management...</main>;
  }

  if (!order) {
    return (
      <main className="p-6">
        <p className="text-red-500">{error || "Order not found."}</p>
      </main>
    );
  }

  return (
    <main className="space-y-6 p-4 md:p-6">
      <div>
        <a
          href={`/sbl/orders/${orderId}`}
          className="text-sm text-blue-600 hover:underline"
        >
          &larr; Back to Order
        </a>

        <h1 className="mt-3 text-2xl font-bold text-gray-900">
          Parcel Management
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Order: {order.orderNumber}
        </p>
      </div>

      {message && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">
          {message}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-gray-900">
          Create New Parcel
        </h2>

        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Delivery Method
            </label>

            <select
              value={deliveryMethod}
              onChange={(event) => setDeliveryMethod(event.target.value)}
              className="w-full rounded-lg border border-gray-300 p-2 text-gray-900"
            >
              <option value="INDIA_POST">India Post</option>
              <option value="APSRTC">APSRTC</option>
              <option value="SHOP_PICKUP">Shop Pickup</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Carrier Name
            </label>

            <input
              value={carrierName}
              onChange={(event) => setCarrierName(event.target.value)}
              placeholder="Optional carrier name"
              className="w-full rounded-lg border border-gray-300 p-2 text-gray-900"
            />
          </div>

          <div>
            <h3 className="mb-2 text-sm font-semibold text-gray-800">
              Select Books and Quantities
            </h3>

            <div className="space-y-3">
              {order.items.map((item) => {
                const remaining = getRemainingQuantity(item);

                return (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 p-3"
                  >
                    <div>
                      <p className="font-medium text-gray-900">
                        {item.bookTitle}
                      </p>
                      <p className="text-xs text-gray-500">
                        Ordered: {item.quantity} | Already packed:{" "}
                        {getPackedQuantity(item.id)} | Remaining: {remaining}
                      </p>
                    </div>

                    <input
                      type="number"
                      min="0"
                      max={remaining}
                      value={quantities[item.id] || 0}
                      disabled={remaining === 0}
                      onChange={(event) => {
                        const value = Math.max(
                          0,
                          Math.min(remaining, Number(event.target.value))
                        );

                        setQuantities((previous) => ({
                          ...previous,
                          [item.id]: value,
                        }));
                      }}
                      className="w-24 rounded-lg border border-gray-300 p-2 text-gray-900"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Packing Notes
            </label>

            <textarea
              value={deliveryNotes}
              onChange={(event) => setDeliveryNotes(event.target.value)}
              rows={2}
              placeholder="Optional packing notes"
              className="w-full rounded-lg border border-gray-300 p-2 text-gray-900"
            />
          </div>
        </div>

        <button
          onClick={createParcel}
          disabled={saving}
          className="mt-4 rounded-lg bg-blue-700 px-5 py-2.5 font-medium text-white hover:bg-blue-800 disabled:opacity-50"
        >
          {saving ? "Processing..." : "Create and Pack Parcel"}
        </button>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">
          Existing Parcels ({parcels.length})
        </h2>

        {parcels.length === 0 && (
          <div className="rounded-xl border border-gray-200 bg-white p-5 text-sm text-gray-500">
            No parcels created for this order yet.
          </div>
        )}

        {parcels.map((parcel) => {
          const dispatchDetails = dispatchData[parcel.id] || {
            trackingNumber: "",
            carrierName: parcel.carrierName || "",
            estimatedDelivery: "",
          };

          return (
            <article
              key={parcel.id}
              className="space-y-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-gray-900">
                    Parcel #{parcel.parcelNumber}
                  </h3>

                  <p className="text-sm text-gray-500">
                    {parcel.deliveryMethod.replaceAll("_", " ")}
                  </p>
                </div>

                <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-800">
                  {parcel.status.replaceAll("_", " ")}
                </span>
              </div>

              <div>
                <h4 className="mb-2 text-sm font-semibold text-gray-700">
                  Books in this parcel
                </h4>

                {parcel.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex justify-between border-b py-2 text-sm text-gray-700"
                  >
                    <span>
                      {item.orderItem?.bookTitle ||
                        order.items.find(
                          (orderItem) => orderItem.id === item.orderItemId
                        )?.bookTitle ||
                        "Book"}
                    </span>

                    <span>Qty: {item.quantity}</span>
                  </div>
                ))}
              </div>

              {parcel.trackingNumber && (
                <p className="text-sm text-gray-700">
                  Courier Tracking Number:{" "}
                  <strong>{parcel.trackingNumber}</strong>
                </p>
              )}

              <div className="space-y-3 rounded-lg border border-blue-100 bg-blue-50 p-4">
                <h4 className="font-semibold text-blue-950">
                  Customer Tracking Link
                </h4>

                <p className="break-all text-xs text-gray-600">
                  {getTrackingUrl(parcel.trackingCode)}
                </p>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => copyTrackingLink(parcel.trackingCode)}
                    className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
                  >
                    Copy Tracking Link
                  </button>

                  <button
                    type="button"
                    onClick={() => openTrackingLink(parcel.trackingCode)}
                    className="rounded-lg border border-blue-700 px-4 py-2 text-sm font-medium text-blue-800 hover:bg-blue-100"
                  >
                    Open Tracking Page
                  </button>
                </div>
              </div>

              {parcel.status === "PACKED" && (
                <div className="space-y-3 rounded-lg bg-gray-50 p-4">
                  <h4 className="font-semibold text-gray-800">
                    Dispatch Details
                  </h4>

                  {parcel.deliveryMethod !== "SHOP_PICKUP" && (
                    <input
                      value={dispatchDetails.trackingNumber}
                      onChange={(event) =>
                        setDispatchData((previous) => ({
                          ...previous,
                          [parcel.id]: {
                            ...dispatchDetails,
                            trackingNumber: event.target.value,
                          },
                        }))
                      }
                      placeholder="Courier tracking number"
                      className="w-full rounded-lg border border-gray-300 p-2 text-gray-900"
                    />
                  )}

                  <input
                    value={dispatchDetails.carrierName}
                    onChange={(event) =>
                      setDispatchData((previous) => ({
                        ...previous,
                        [parcel.id]: {
                          ...dispatchDetails,
                          carrierName: event.target.value,
                        },
                      }))
                    }
                    placeholder="Carrier name"
                    className="w-full rounded-lg border border-gray-300 p-2 text-gray-900"
                  />

                  <label className="block text-sm text-gray-700">
                    Estimated Delivery
                  </label>

                  <input
                    type="date"
                    value={dispatchDetails.estimatedDelivery}
                    onChange={(event) =>
                      setDispatchData((previous) => ({
                        ...previous,
                        [parcel.id]: {
                          ...dispatchDetails,
                          estimatedDelivery: event.target.value,
                        },
                      }))
                    }
                    className="w-full rounded-lg border border-gray-300 p-2 text-gray-900"
                  />

                  <button
                    onClick={() => dispatchParcel(parcel)}
                    disabled={saving}
                    className="rounded-lg bg-green-700 px-4 py-2 text-sm font-medium text-white hover:bg-green-800 disabled:opacity-50"
                  >
                    Confirm Dispatch
                  </button>
                </div>
              )}

              {[
                "DISPATCHED",
                "IN_TRANSIT",
                "OUT_FOR_DELIVERY",
              ].includes(parcel.status) && (
                <div className="space-y-3 rounded-lg bg-gray-50 p-4">
                  <h4 className="font-semibold text-gray-800">
                    Update Delivery
                  </h4>

                  <textarea
                    rows={2}
                    value={statusNotes[parcel.id] || ""}
                    onChange={(event) =>
                      setStatusNotes((previous) => ({
                        ...previous,
                        [parcel.id]: event.target.value,
                      }))
                    }
                    placeholder="Delivery notes or failure reason"
                    className="w-full rounded-lg border border-gray-300 p-2 text-gray-900"
                  />

                  <div className="flex flex-wrap gap-2">
                    {parcel.status !== "IN_TRANSIT" && (
                      <button
                        onClick={() =>
                          updateParcelStatus(parcel, "IN_TRANSIT")
                        }
                        disabled={saving}
                        className="rounded-lg bg-blue-700 px-3 py-2 text-sm text-white disabled:opacity-50"
                      >
                        In Transit
                      </button>
                    )}

                    {parcel.status !== "OUT_FOR_DELIVERY" && (
                      <button
                        onClick={() =>
                          updateParcelStatus(parcel, "OUT_FOR_DELIVERY")
                        }
                        disabled={saving}
                        className="rounded-lg bg-purple-700 px-3 py-2 text-sm text-white disabled:opacity-50"
                      >
                        Out for Delivery
                      </button>
                    )}

                    <button
                      onClick={() => updateParcelStatus(parcel, "DELIVERED")}
                      disabled={saving}
                      className="rounded-lg bg-green-700 px-3 py-2 text-sm text-white disabled:opacity-50"
                    >
                      Mark Delivered
                    </button>

                    <button
                      onClick={() =>
                        updateParcelStatus(parcel, "DELIVERY_FAILED")
                      }
                      disabled={saving}
                      className="rounded-lg bg-red-700 px-3 py-2 text-sm text-white disabled:opacity-50"
                    >
                      Delivery Failed
                    </button>
                  </div>
                </div>
              )}

              {parcel.status === "DELIVERED" && (
                <p className="text-sm font-medium text-green-700">
                  This parcel has been delivered.
                </p>
              )}
            </article>
          );
        })}
      </section>
    </main>
  );
}
