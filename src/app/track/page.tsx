
"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  BookOpen,
  Package,
  Truck,
  MapPin,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Search,
} from "lucide-react";

type TrackingData = {
  orderNumber: string;
  parcelNumber: number;
  deliveryMethod: string;
  status: string;
  carrierName: string | null;
  trackingNumber: string | null;
  packedAt: string;
  dispatchedAt: string | null;
  estimatedDelivery: string | null;
  deliveredAt: string | null;
};

const steps = [
  { status: "PACKED", label: "Parcel packed", icon: Package },
  { status: "DISPATCHED", label: "Dispatched", icon: Truck },
  { status: "IN_TRANSIT", label: "In transit", icon: MapPin },
  { status: "OUT_FOR_DELIVERY", label: "Out for delivery", icon: Truck },
  { status: "DELIVERED", label: "Delivered", icon: CheckCircle2 },
];

const labels: Record<string, string> = {
  PACKED: "Packed",
  DISPATCHED: "Dispatched",
  IN_TRANSIT: "In transit",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  DELIVERY_FAILED: "Delivery failed",
  RETURNED: "Returned",
  CANCELLED: "Cancelled",
};

function formatDate(value: string | null) {
  if (!value) return "Not available";

  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function TrackingPage() {
  const searchParams = useSearchParams();

  const [trackingCode, setTrackingCode] = useState("");
  const [data, setData] = useState<TrackingData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const trackParcel = useCallback(async (code: string) => {
    const cleanCode = code.trim();

    setData(null);
    setError("");

    if (!cleanCode) {
      setError("Please enter your tracking code.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `/api/track/${encodeURIComponent(cleanCode)}`,
        { cache: "no-store" }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Tracking information not found."
        );
      }

      setData(result.data);
      setTrackingCode(cleanCode);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to retrieve tracking information."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const code = searchParams.get("code");

    if (code) {
      setTrackingCode(code);
      void trackParcel(code);
    }
  }, [searchParams, trackParcel]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await trackParcel(trackingCode);
  }

  const currentStep = data
    ? steps.findIndex((step) => step.status === data.status)
    : -1;

  const exceptionalStatus =
    data &&
    ["DELIVERY_FAILED", "RETURNED", "CANCELLED"].includes(data.status);

  return (
    <main className="min-h-screen bg-[#f4f6fb] px-4 py-10 text-slate-900 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <header className="mb-8 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-950 text-white">
            <BookOpen size={28} />
          </div>

          <h1 className="text-2xl font-bold sm:text-3xl">
            Suresh Book Links
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Track your book parcel
          </p>
        </header>

        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-2 text-lg font-bold">Track your order</h2>

          <p className="mb-5 text-sm text-slate-500">
            Enter the tracking code shared with you by Suresh Book Links.
          </p>

          <form onSubmit={handleSubmit} className="space-y-3">
            <label
              htmlFor="trackingCode"
              className="block text-sm font-semibold"
            >
              Tracking code
            </label>

            <input
              id="trackingCode"
              value={trackingCode}
              onChange={(event) => setTrackingCode(event.target.value)}
              placeholder="Enter your tracking code"
              autoComplete="off"
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-800 focus:ring-2 focus:ring-blue-100"
            />

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-950 px-5 py-3 font-semibold text-white hover:bg-blue-900 disabled:opacity-60"
            >
              {loading ? (
                <RefreshCw size={18} className="animate-spin" />
              ) : (
                <Search size={18} />
              )}
              {loading ? "Searching..." : "Track Parcel"}
            </button>
          </form>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              {error}
            </div>
          )}
        </section>

        {data && (
          <div className="space-y-5">
            <section className="rounded-2xl bg-blue-950 p-6 text-white shadow-lg">
              <p className="text-sm text-blue-200">
                Current parcel status
              </p>

              <h2 className="mt-2 text-2xl font-bold">
                {labels[data.status] || data.status}
              </h2>

              <p className="mt-2 text-sm text-blue-200">
                Order: {data.orderNumber}
              </p>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="mb-5 text-lg font-bold">
                Delivery progress
              </h3>

              {exceptionalStatus ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-800">
                  <p className="font-semibold">{labels[data.status]}</p>
                  <p className="mt-2 text-sm">
                    Please contact Suresh Book Links for more information.
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  {steps.map((step, index) => {
                    const Icon = step.icon;
                    const completed = currentStep >= index;

                    return (
                      <div
                        key={step.status}
                        className="flex items-start gap-4"
                      >
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                            completed
                              ? "bg-blue-950 text-white"
                              : "bg-slate-100 text-slate-400"
                          }`}
                        >
                          <Icon size={19} />
                        </div>

                        <div className="pt-1">
                          <p
                            className={`font-semibold ${
                              completed
                                ? "text-slate-900"
                                : "text-slate-400"
                            }`}
                          >
                            {step.label}
                          </p>

                          {step.status === "PACKED" && (
                            <p className="mt-1 text-xs text-slate-500">
                              {formatDate(data.packedAt)}
                            </p>
                          )}

                          {step.status === "DISPATCHED" && (
                            <p className="mt-1 text-xs text-slate-500">
                              {formatDate(data.dispatchedAt)}
                            </p>
                          )}

                          {step.status === "DELIVERED" && data.deliveredAt && (
                            <p className="mt-1 text-xs text-slate-500">
                              {formatDate(data.deliveredAt)}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="mb-5 text-lg font-bold">
                Parcel information
              </h3>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-slate-400">Parcel number</p>
                  <p className="mt-1 font-semibold">
                    #{data.parcelNumber}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-400">Delivery method</p>
                  <p className="mt-1 font-semibold">
                    {data.deliveryMethod.replaceAll("_", " ")}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-400">Courier</p>
                  <p className="mt-1 font-semibold">
                    {data.carrierName || "Not provided"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-400">
                    Courier tracking number
                  </p>
                  <p className="mt-1 break-all font-semibold">
                    {data.trackingNumber || "Not provided"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-400">Packed on</p>
                  <p className="mt-1 text-sm font-semibold">
                    {formatDate(data.packedAt)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-400">Dispatched on</p>
                  <p className="mt-1 text-sm font-semibold">
                    {formatDate(data.dispatchedAt)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-400">
                    Estimated delivery
                  </p>
                  <p className="mt-1 text-sm font-semibold">
                    {formatDate(data.estimatedDelivery)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-400">Delivered on</p>
                  <p className="mt-1 text-sm font-semibold">
                    {formatDate(data.deliveredAt)}
                  </p>
                </div>
              </div>
            </section>
          </div>
        )}
      </div>

      <footer className="mt-8 text-center text-xs text-slate-400">
        Suresh Book Links · Parcel tracking
      </footer>
    </main>
  );
}
