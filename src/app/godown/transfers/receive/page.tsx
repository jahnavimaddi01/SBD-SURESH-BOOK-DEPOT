
"use client";

import { useCallback, useEffect, useState } from "react";

type TransferItem = {
  id: string;
  bookId: string;
  sentQty: number;
  receivedQty: number;
  book: {
    id: string;
    title: string;
  };
};

type ReceiptItem = {
  id: string;
  transferItemId: string;
  receivedQty: number;
  discrepancyQty: number;
};

type Receipt = {
  id: string;
  receivedAt: string;
  notes: string | null;
  items: ReceiptItem[];
};

type Transfer = {
  id: string;
  transferNumber: string;
  source: string;
  destination: string;
  status: string;
  createdAt: string;
  notes: string | null;
  items: TransferItem[];
  receipts: Receipt[];
};

type Entry = {
  receivedQty: string;
  discrepancyQty: string;
};

export default function ReceiveTransfersPage() {
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [entries, setEntries] = useState<Record<string, Entry>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadTransfers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/transfers", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load transfers.");
      }

      setTransfers(data.transfers || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load transfers."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTransfers();
  }, [loadTransfers]);

  function getRemaining(item: TransferItem) {
    return Math.max(item.sentQty - item.receivedQty, 0);
  }

  function updateEntry(
    itemId: string,
    field: keyof Entry,
    value: string
  ) {
    setEntries((previous) => ({
      ...previous,
      [itemId]: {
        receivedQty: previous[itemId]?.receivedQty ?? "",
        discrepancyQty: previous[itemId]?.discrepancyQty ?? "",
        [field]: value,
      },
    }));
  }

  async function submitReceipt(transfer: Transfer) {
    setError("");
    setSuccess("");

    const receiptItems = transfer.items
      .map((item) => {
        const entry = entries[item.id];

        const receivedQty = Number(entry?.receivedQty || 0);
        const discrepancyQty = Number(entry?.discrepancyQty || 0);
        const remaining = getRemaining(item);

        return {
          transferItemId: item.id,
          receivedQty,
          discrepancyQty,
          remaining,
        };
      })
      .filter(
        (item) =>
          item.receivedQty > 0 || item.discrepancyQty > 0
      );

    if (receiptItems.length === 0) {
      setError("Enter a received quantity or discrepancy first.");
      return;
    }

    for (const item of receiptItems) {
      if (
        !Number.isSafeInteger(item.receivedQty) ||
        !Number.isSafeInteger(item.discrepancyQty) ||
        item.receivedQty < 0 ||
        item.discrepancyQty < 0
      ) {
        setError("Enter valid whole-number quantities.");
        return;
      }

      if (
        item.receivedQty + item.discrepancyQty >
        item.remaining
      ) {
        setError(
          "Received quantity plus discrepancy cannot exceed the remaining transfer quantity."
        );
        return;
      }
    }

    try {
      setSavingId(transfer.id);

      const response = await fetch(
        `/api/transfers/${transfer.id}/receive`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            notes: notes[transfer.id] || "",
            items: receiptItems.map((item) => ({
              transferItemId: item.transferItemId,
              receivedQty: item.receivedQty,
              discrepancyQty: item.discrepancyQty,
            })),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to record receipt.");
      }

      setSuccess(
        `Receipt recorded successfully for ${transfer.transferNumber}.`
      );

      setEntries((previous) => {
        const updated = { ...previous };

        for (const item of transfer.items) {
          delete updated[item.id];
        }

        return updated;
      });

      setNotes((previous) => {
        const updated = { ...previous };
        delete updated[transfer.id];
        return updated;
      });

      await loadTransfers();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to record receipt."
      );
    } finally {
      setSavingId(null);
    }
  }

  const pendingTransfers = transfers.filter(
    (transfer) =>
      transfer.status === "IN_TRANSIT" ||
      transfer.status === "PARTIALLY_RECEIVED"
  );

  return (
    <main className="min-h-screen bg-slate-50 p-4 text-slate-900 sm:p-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-blue-700">
              SURESH BOOK DEPOT
            </p>
            <h1 className="mt-1 text-2xl font-bold">
              Receive SBL Transfers
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Record books physically received from SBL into SBD stock.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadTransfers()}
            disabled={loading}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-slate-100 disabled:opacity-50"
          >
            Refresh
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border bg-white p-4">
            <p className="text-sm text-slate-500">Total transfers</p>
            <p className="mt-1 text-2xl font-bold">
              {transfers.length}
            </p>
          </div>

          <div className="rounded-xl border bg-white p-4">
            <p className="text-sm text-slate-500">Pending transfers</p>
            <p className="mt-1 text-2xl font-bold text-amber-600">
              {pendingTransfers.length}
            </p>
          </div>

          <div className="rounded-xl border bg-white p-4">
            <p className="text-sm text-slate-500">Completed transfers</p>
            <p className="mt-1 text-2xl font-bold text-green-700">
              {
                transfers.filter(
                  (transfer) => transfer.status === "RECEIVED"
                ).length
              }
            </p>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
            {success}
          </div>
        )}

        {loading ? (
          <div className="rounded-xl border bg-white p-8 text-center text-slate-500">
            Loading transfers...
          </div>
        ) : pendingTransfers.length === 0 ? (
          <div className="rounded-xl border bg-white p-10 text-center">
            <h2 className="font-semibold">
              No pending transfers
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              New SBL to SBD transfers will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {pendingTransfers.map((transfer) => (
              <section
                key={transfer.id}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-slate-50 p-4">
                  <div>
                    <h2 className="font-bold">
                      {transfer.transferNumber}
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      SBL → SBD ·{" "}
                      {new Date(transfer.createdAt).toLocaleString()}
                    </p>
                  </div>

                  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                    {transfer.status.replaceAll("_", " ")}
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[700px] text-left text-sm">
                    <thead className="bg-slate-100 text-xs uppercase text-slate-600">
                      <tr>
                        <th className="p-3">Book</th>
                        <th className="p-3">Sent</th>
                        <th className="p-3">Already received</th>
                        <th className="p-3">Remaining</th>
                        <th className="p-3">Received now</th>
                        <th className="p-3">Discrepancy</th>
                      </tr>
                    </thead>

                    <tbody>
                      {transfer.items.map((item) => {
                        const remaining = getRemaining(item);

                        return (
                          <tr
                            key={item.id}
                            className="border-t"
                          >
                            <td className="p-3 font-medium">
                              {item.book.title}
                            </td>
                            <td className="p-3">{item.sentQty}</td>
                            <td className="p-3">
                              {item.receivedQty}
                            </td>
                            <td className="p-3 font-semibold text-amber-700">
                              {remaining}
                            </td>
                            <td className="p-3">
                              <input
                                type="number"
                                min="0"
                                max={remaining}
                                step="1"
                                value={
                                  entries[item.id]?.receivedQty ?? ""
                                }
                                onChange={(event) =>
                                  updateEntry(
                                    item.id,
                                    "receivedQty",
                                    event.target.value
                                  )
                                }
                                className="w-24 rounded-lg border border-slate-300 px-2 py-2"
                                disabled={remaining === 0}
                              />
                            </td>
                            <td className="p-3">
                              <input
                                type="number"
                                min="0"
                                max={remaining}
                                step="1"
                                value={
                                  entries[item.id]?.discrepancyQty ?? ""
                                }
                                onChange={(event) =>
                                  updateEntry(
                                    item.id,
                                    "discrepancyQty",
                                    event.target.value
                                  )
                                }
                                className="w-24 rounded-lg border border-slate-300 px-2 py-2"
                                disabled={remaining === 0}
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="space-y-3 border-t p-4">
                  <div>
                    <label className="mb-1 block text-sm font-medium">
                      Receipt notes
                    </label>
                    <textarea
                      value={notes[transfer.id] || ""}
                      onChange={(event) =>
                        setNotes((previous) => ({
                          ...previous,
                          [transfer.id]: event.target.value,
                        }))
                      }
                      rows={2}
                      placeholder="Optional notes about this receipt..."
                      className="w-full rounded-lg border border-slate-300 p-3 text-sm"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-slate-500">
                      Only physically received books will be added to SBD stock.
                      Discrepancies are recorded separately.
                    </p>

                    <button
                      type="button"
                      onClick={() => void submitReceipt(transfer)}
                      disabled={savingId === transfer.id}
                      className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                    >
                      {savingId === transfer.id
                        ? "Saving..."
                        : "Record Receipt"}
                    </button>
                  </div>
                </div>
              </section>
            ))}
          </div>
        )}

        <section className="rounded-xl border bg-white p-4">
          <h2 className="font-semibold">Transfer history</h2>
          <p className="mt-1 text-sm text-slate-500">
            Completed transfers are retained in the system for reference.
          </p>

          <div className="mt-3 space-y-2">
            {transfers
              .filter((transfer) => transfer.status === "RECEIVED")
              .map((transfer) => (
                <div
                  key={transfer.id}
                  className="flex flex-wrap justify-between gap-2 rounded-lg bg-slate-50 p-3 text-sm"
                >
                  <span className="font-medium">
                    {transfer.transferNumber}
                  </span>
                  <span className="text-green-700">
                    Received ·{" "}
                    {new Date(transfer.createdAt).toLocaleDateString()}
                  </span>
                </div>
              ))}

            {transfers.filter(
              (transfer) => transfer.status === "RECEIVED"
            ).length === 0 && (
              <p className="text-sm text-slate-400">
                No completed transfers yet.
              </p>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
