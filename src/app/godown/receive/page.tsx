
"use client";

import { useCallback, useEffect, useState } from "react";
import { PackageCheck, RefreshCw, Truck } from "lucide-react";

type TransferItem = {
  id: string;
  sentQty: number;
  receivedQty: number;
  book: {
    id: string;
    title: string;
  };
};

type Transfer = {
  id: string;
  transferNumber: string;
  source: string;
  destination: string;
  status: string;
  createdAt: string;
  items: TransferItem[];
};

export default function ReceiveStockPage() {
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [discrepancies, setDiscrepancies] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadTransfers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/transfers");
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load transfers.");
      }

      setTransfers(data.transfers || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load transfers."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTransfers();
  }, [loadTransfers]);

  const pendingTransfers = transfers.filter(
    (transfer) =>
      transfer.status === "IN_TRANSIT" ||
      transfer.status === "PARTIALLY_RECEIVED"
  );

  const selectedTransfer = pendingTransfers.find(
    (transfer) => transfer.id === selectedId
  );

  const remainingItems =
    selectedTransfer?.items.filter(
      (item) => item.sentQty - item.receivedQty > 0
    ) || [];

  const submitReceipt = async () => {
    setError("");
    setMessage("");

    if (!selectedTransfer) {
      setError("Select a transfer first.");
      return;
    }

    const receiptItems = remainingItems
      .map((item) => ({
        transferItemId: item.id,
        receivedQty: Number(quantities[item.id] || 0),
        discrepancyQty: Number(discrepancies[item.id] || 0),
      }))
      .filter((item) => item.receivedQty > 0);

    if (receiptItems.length === 0) {
      setError("Enter at least one physically received quantity.");
      return;
    }

    for (const item of receiptItems) {
      const original = remainingItems.find(
        (entry) => entry.id === item.transferItemId
      );

      const remaining = original
        ? original.sentQty - original.receivedQty
        : 0;

      if (
        !Number.isSafeInteger(item.receivedQty) ||
        item.receivedQty < 1 ||
        item.receivedQty > remaining
      ) {
        setError("Received quantity cannot exceed the remaining quantity.");
        return;
      }

      if (
        !Number.isSafeInteger(item.discrepancyQty) ||
        item.discrepancyQty < 0 ||
        item.discrepancyQty >
          remaining - item.receivedQty
      ) {
        setError("Enter a valid discrepancy quantity.");
        return;
      }
    }

    setBusy(true);

    try {
      const response = await fetch(
        `/api/transfers/${selectedTransfer.id}/receive`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            notes,
            items: receiptItems,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to record receipt.");
      }

      setMessage(
        `Receipt recorded successfully for ${selectedTransfer.transferNumber}.`
      );
      setSelectedId("");
      setQuantities({});
      setDiscrepancies({});
      setNotes("");

      await loadTransfers();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to record receipt."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-sm text-blue-400">
            <PackageCheck size={17} />
            Physical stock receiving
          </div>
          <h1 className="mt-1 text-2xl font-bold text-white">
            Receive Stock
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Record only the books physically received at the destination.
          </p>
        </div>

        <button
          onClick={loadTransfers}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-200 hover:bg-slate-800"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {message && (
        <div className="rounded-lg border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-300">
          {message}
        </div>
      )}

      <section className="rounded-xl border border-slate-800 bg-slate-900 p-5">
        <div className="mb-4 flex items-center gap-2">
          <Truck className="text-blue-400" />
          <h2 className="font-semibold text-white">
            Pending Transfers
          </h2>
          <span className="rounded-full bg-slate-800 px-2 py-1 text-xs text-slate-300">
            {pendingTransfers.length}
          </span>
        </div>

        {loading ? (
          <p className="py-6 text-center text-slate-400">
            Loading transfers...
          </p>
        ) : pendingTransfers.length === 0 ? (
          <p className="py-6 text-center text-slate-400">
            No pending transfers to receive.
          </p>
        ) : (
          <div className="space-y-3">
            {pendingTransfers.map((transfer) => (
              <button
                key={transfer.id}
                onClick={() => {
                  setSelectedId(transfer.id);
                  setQuantities({});
                  setDiscrepancies({});
                  setNotes("");
                  setError("");
                  setMessage("");
                }}
                className={`w-full rounded-lg border p-4 text-left transition ${
                  selectedId === transfer.id
                    ? "border-blue-500 bg-blue-500/10"
                    : "border-slate-700 bg-slate-950 hover:border-slate-500"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-white">
                    {transfer.transferNumber}
                  </span>
                  <span className="text-xs text-blue-300">
                    {transfer.status.replaceAll("_", " ")}
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-400">
                  {transfer.source} → {transfer.destination}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {transfer.items.length} book entries
                </p>
              </button>
            ))}
          </div>
        )}
      </section>

      {selectedTransfer && (
        <section className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <h2 className="text-lg font-semibold text-white">
            Record Physical Receipt
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            Transfer: {selectedTransfer.transferNumber}
          </p>

          <div className="mt-5 space-y-4">
            {remainingItems.map((item) => {
              const remaining = item.sentQty - item.receivedQty;

              return (
                <div
                  key={item.id}
                  className="rounded-lg border border-slate-700 bg-slate-950 p-4"
                >
                  <p className="font-medium text-white">
                    {item.book.title}
                  </p>

                  <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-400">
                    <span>Sent: {item.sentQty}</span>
                    <span>Previously received: {item.receivedQty}</span>
                    <span className="text-orange-300">
                      Remaining: {remaining}
                    </span>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs text-slate-400">
                        Physically received now
                      </label>
                      <input
                        type="number"
                        min="0"
                        max={remaining}
                        value={quantities[item.id] || ""}
                        onChange={(event) =>
                          setQuantities((previous) => ({
                            ...previous,
                            [item.id]: event.target.value,
                          }))
                        }
                        placeholder="Enter quantity"
                        className="w-full rounded-lg border border-slate-700 bg-slate-900 p-3 text-white"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs text-slate-400">
                        Missing / discrepancy quantity
                      </label>
                      <input
                        type="number"
                        min="0"
                        max={remaining}
                        value={discrepancies[item.id] || ""}
                        onChange={(event) =>
                          setDiscrepancies((previous) => ({
                            ...previous,
                            [item.id]: event.target.value,
                          }))
                        }
                        placeholder="Optional"
                        className="w-full rounded-lg border border-slate-700 bg-slate-900 p-3 text-white"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-5">
            <label className="mb-2 block text-sm text-slate-400">
              Receipt notes (optional)
            </label>
            <textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              rows={3}
              placeholder="Condition, parcel details or other notes..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white"
            />
          </div>

          <button
            onClick={submitReceipt}
            disabled={busy || remainingItems.length === 0}
            className="mt-5 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
          >
            {busy ? "Saving Receipt..." : "Confirm Physical Receipt"}
          </button>

          <p className="mt-3 text-xs text-slate-500">
            Only the received quantity is added to destination stock.
            Unreceived quantities remain pending.
          </p>
        </section>
      )}
    </div>
  );
}
