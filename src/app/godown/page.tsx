
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Warehouse,
  RefreshCw,
  ArrowRightLeft,
  PackageCheck,
  Search,
  Clock,
  CheckCircle2,
  Truck,
} from "lucide-react";

type Book = {
  id: string;
  title: string;
  author: string | null;
  stock: {
    location: string;
    quantity: number;
    reservedQty: number;
    availableQty: number;
  }[];
};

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

type Transfer = {
  id: string;
  transferNumber: string;
  source: string;
  destination: string;
  status: string;
  createdAt: string;
  notes: string | null;
  items: TransferItem[];
};

export default function GodownPage() {
  const [books, setBooks] = useState<Book[]>([]);
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [source, setSource] = useState("GODOWN");
  const [destination, setDestination] = useState("SBD");
  const [selectedBook, setSelectedBook] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [items, setItems] = useState<
    { bookId: string; title: string; quantity: number }[]
  >([]);
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [bookResponse, transferResponse] = await Promise.all([
        fetch("/api/books"),
        fetch("/api/transfers"),
      ]);

      const bookData = await bookResponse.json();
      const transferData = await transferResponse.json();

      if (!bookResponse.ok) {
        throw new Error(bookData.message || "Unable to load books.");
      }

      if (!transferResponse.ok) {
        throw new Error(
          transferData.message || "Unable to load transfers."
        );
      }

      setBooks(bookData.books || []);
      setTransfers(transferData.transfers || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const availableBooks = books.filter((book) => {
    const stock = book.stock.find(
      (entry) => entry.location === source
    );
    return (
      stock &&
      stock.availableQty > 0 &&
      book.title.toLowerCase().includes(search.toLowerCase())
    );
  });

  const addItem = () => {
    setError("");
    setMessage("");

    const book = books.find((entry) => entry.id === selectedBook);
    const qty = Number(quantity);

    if (!book) {
      setError("Please select a book.");
      return;
    }

    if (!Number.isSafeInteger(qty) || qty <= 0) {
      setError("Enter a valid quantity.");
      return;
    }

    const stock = book.stock.find(
      (entry) => entry.location === source
    );

    const alreadyAdded = items
      .filter((item) => item.bookId === book.id)
      .reduce((sum, item) => sum + item.quantity, 0);

    if (!stock || alreadyAdded + qty > stock.availableQty) {
      setError("Quantity exceeds available stock.");
      return;
    }

    const existing = items.find(
      (item) => item.bookId === book.id
    );

    if (existing) {
      setItems(
        items.map((item) =>
          item.bookId === book.id
            ? { ...item, quantity: item.quantity + qty }
            : item
        )
      );
    } else {
      setItems([
        ...items,
        { bookId: book.id, title: book.title, quantity: qty },
      ]);
    }

    setSelectedBook("");
    setQuantity("1");
    setSearch("");
  };

  const createTransfer = async () => {
    setError("");
    setMessage("");

    if (items.length === 0) {
      setError("Add at least one book.");
      return;
    }

    setBusy(true);

    try {
      const response = await fetch("/api/transfers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source,
          destination,
          notes,
          items: items.map((item) => ({
            bookId: item.bookId,
            quantity: item.quantity,
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Transfer failed.");
      }

      setMessage(
        `Transfer ${data.transfer.transferNumber} created successfully.`
      );
      setItems([]);
      setNotes("");
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Transfer failed."
      );
    } finally {
      setBusy(false);
    }
  };

  const godownStock = books.reduce((total, book) => {
    const stock = book.stock.find(
      (entry) => entry.location === "GODOWN"
    );
    return total + (stock?.quantity || 0);
  }, 0);

  const pendingCount = transfers.filter(
    (transfer) =>
      transfer.status === "IN_TRANSIT" ||
      transfer.status === "PARTIALLY_RECEIVED"
  ).length;

  const formatStatus = (status: string) =>
    status.replaceAll("_", " ");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-blue-400">
            <Warehouse size={17} />
            Shared warehouse
          </div>
          <h1 className="mt-1 text-2xl font-bold text-white">
            Godown Management
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Manage shared stock and transfers between the godown,
            SBD and SBL.
          </p>
        </div>

        <button
          onClick={loadData}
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

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">Total Godown Stock</p>
            <Warehouse className="text-blue-400" />
          </div>
          <p className="mt-3 text-3xl font-bold text-white">
            {godownStock.toLocaleString("en-IN")}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Physical units currently recorded
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">Pending Transfers</p>
            <Truck className="text-orange-400" />
          </div>
          <p className="mt-3 text-3xl font-bold text-white">
            {pendingCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            In transit or partially received
          </p>
        </div>
      </div>

      <section className="rounded-xl border border-slate-800 bg-slate-900 p-5">
        <div className="mb-5 flex items-center gap-2">
          <ArrowRightLeft className="text-blue-400" />
          <h2 className="text-lg font-semibold text-white">
            Create Stock Transfer
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm text-slate-400">
              Transfer From
            </label>
            <select
              value={source}
              onChange={(event) => {
                setSource(event.target.value);
                setItems([]);
                setSelectedBook("");
              }}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white"
            >
              <option value="GODOWN">Common Godown</option>
              <option value="SBD">Suresh Book Depot (SBD)</option>
              <option value="SBL">Suresh Book Links (SBL)</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm text-slate-400">
              Transfer To
            </label>
            <select
              value={destination}
              onChange={(event) =>
                setDestination(event.target.value)
              }
              className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white"
            >
              <option value="GODOWN">Common Godown</option>
              <option value="SBD">Suresh Book Depot (SBD)</option>
              <option value="SBL">Suresh Book Links (SBL)</option>
            </select>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_120px_auto]">
          <div>
            <label className="mb-2 block text-sm text-slate-400">
              Search and select book
            </label>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search book title..."
              className="mb-2 w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white"
            />
            <select
              value={selectedBook}
              onChange={(event) =>
                setSelectedBook(event.target.value)
              }
              className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white"
            >
              <option value="">Select a book</option>
              {availableBooks.map((book) => {
                const stock = book.stock.find(
                  (entry) => entry.location === source
                );
                return (
                  <option key={book.id} value={book.id}>
                    {book.title} — Available: {stock?.availableQty || 0}
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm text-slate-400">
              Quantity
            </label>
            <input
              type="number"
              min="1"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white"
            />
          </div>

          <div className="flex items-end">
            <button
              onClick={addItem}
              className="w-full rounded-lg bg-blue-600 px-5 py-3 font-medium text-white hover:bg-blue-500"
            >
              Add Book
            </button>
          </div>
        </div>

        {items.length > 0 && (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-slate-400">
                <tr className="border-b border-slate-800">
                  <th className="py-3">Book</th>
                  <th className="py-3">Quantity</th>
                  <th className="py-3">Action</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr
                    key={item.bookId}
                    className="border-b border-slate-800 text-slate-200"
                  >
                    <td className="py-3">{item.title}</td>
                    <td className="py-3">{item.quantity}</td>
                    <td className="py-3">
                      <button
                        onClick={() =>
                          setItems(
                            items.filter(
                              (entry) =>
                                entry.bookId !== item.bookId
                            )
                          )
                        }
                        className="text-red-400 hover:text-red-300"
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-4">
          <label className="mb-2 block text-sm text-slate-400">
            Notes (optional)
          </label>
          <textarea
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            rows={2}
            placeholder="Transfer details..."
            className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white"
          />
        </div>

        <button
          onClick={createTransfer}
          disabled={busy || items.length === 0}
          className="mt-4 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? "Creating..." : "Create Transfer"}
        </button>
      </section>

      <section className="rounded-xl border border-slate-800 bg-slate-900 p-5">
        <div className="mb-5 flex items-center gap-2">
          <Clock className="text-blue-400" />
          <h2 className="text-lg font-semibold text-white">
            Transfer History
          </h2>
        </div>

        {loading ? (
          <p className="py-8 text-center text-slate-400">
            Loading transfers...
          </p>
        ) : transfers.length === 0 ? (
          <p className="py-8 text-center text-slate-400">
            No stock transfers recorded yet.
          </p>
        ) : (
          <div className="space-y-3">
            {transfers.map((transfer) => (
              <div
                key={transfer.id}
                className="rounded-lg border border-slate-800 bg-slate-950 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-white">
                      {transfer.transferNumber}
                    </p>
                    <p className="mt-1 text-sm text-slate-400">
                      {transfer.source} → {transfer.destination}
                    </p>
                  </div>

                  <span className="rounded-full border border-slate-700 px-3 py-1 text-xs text-blue-300">
                    {formatStatus(transfer.status)}
                  </span>
                </div>

                <div className="mt-3 space-y-2">
                  {transfer.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap justify-between gap-2 text-sm text-slate-300"
                    >
                      <span>{item.book.title}</span>
                      <span>
                        Received: {item.receivedQty} / {item.sentQty}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-slate-800 pt-3 text-xs text-slate-500">
                  <span>
                    {new Date(transfer.createdAt).toLocaleString("en-IN")}
                  </span>
                  <span>
                    {transfer.items.length} book(s)
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
