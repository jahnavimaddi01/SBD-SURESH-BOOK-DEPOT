
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Store,
  BookOpen,
  Package,
  Truck,
  Search,
  RefreshCw,
  ArrowDownToLine,
  ArrowUpFromLine,
  Warehouse,
  AlertTriangle,
} from "lucide-react";

type StockEntry = {
  location: "GODOWN" | "SBD" | "SBL";
  quantity: number;
  availableQty: number;
};

type Book = {
  id: string;
  title: string;
  author?: string | null;
  publisher?: string | null;
  status: string;
  sellingPrice?: number | string | null;
  stock: StockEntry[];
};

type Transfer = {
  id: string;
  transferNumber: string;
  source: string;
  destination: string;
  status: string;
  createdAt: string;
  items: {
    id: string;
    sentQty: number;
    receivedQty: number;
    book: {
      id: string;
      title: string;
    };
  }[];
};

export default function SblDashboardPage() {
  const [books, setBooks] = useState<Book[]>([]);
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [booksResponse, transfersResponse] = await Promise.all([
        fetch("/api/books"),
        fetch("/api/transfers"),
      ]);

      const booksData = await booksResponse.json();
      const transfersData = await transfersResponse.json();

      if (!booksResponse.ok) {
        throw new Error(booksData.message || "Unable to load books.");
      }

      if (!transfersResponse.ok) {
        throw new Error(
          transfersData.message || "Unable to load transfers."
        );
      }

      setBooks(booksData.books || []);
      setTransfers(transfersData.transfers || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load the SBL dashboard."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const stats = useMemo(() => {
    let totalSblStock = 0;
    let totalGodownStock = 0;
    let lowStockBooks = 0;
    let outOfStockBooks = 0;

    for (const book of books) {
      const sblStock =
        book.stock.find((item) => item.location === "SBL")?.quantity || 0;

      const godownStock =
        book.stock.find((item) => item.location === "GODOWN")?.quantity || 0;

      totalSblStock += sblStock;
      totalGodownStock += godownStock;

      if (sblStock === 0) {
        outOfStockBooks++;
      } else if (sblStock <= 5) {
        lowStockBooks++;
      }
    }

    const incomingTransfers = transfers.filter(
      (transfer) =>
        transfer.destination === "SBL" &&
        ["IN_TRANSIT", "PARTIALLY_RECEIVED"].includes(transfer.status)
    );

    const outgoingTransfers = transfers.filter(
      (transfer) =>
        transfer.source === "SBL" &&
        ["IN_TRANSIT", "PARTIALLY_RECEIVED"].includes(transfer.status)
    );

    return {
      totalBooks: books.length,
      totalSblStock,
      totalGodownStock,
      lowStockBooks,
      outOfStockBooks,
      incomingTransfers: incomingTransfers.length,
      outgoingTransfers: outgoingTransfers.length,
    };
  }, [books, transfers]);

  const filteredBooks = books.filter((book) => {
    const query = search.trim().toLowerCase();

    return (
      !query ||
      book.title.toLowerCase().includes(query) ||
      (book.author || "").toLowerCase().includes(query) ||
      (book.publisher || "").toLowerCase().includes(query)
    );
  });

  const pendingTransfers = transfers.filter(
    (transfer) =>
      ["IN_TRANSIT", "PARTIALLY_RECEIVED"].includes(transfer.status) &&
      (transfer.source === "SBL" || transfer.destination === "SBL")
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-blue-400">
            <Store size={17} />
            Suresh Book Links
          </div>

          <h1 className="mt-2 text-2xl font-bold text-white">
            Wholesale Dashboard
          </h1>

          <p className="mt-1 text-sm text-slate-400">
            Manage SBL stock, wholesale operations and godown movements.
          </p>
        </div>

        <button
          onClick={loadDashboard}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-200 hover:bg-slate-800 disabled:opacity-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Book Catalogue"
          value={stats.totalBooks}
          icon={<BookOpen size={21} />}
          description="Active books available in catalogue"
        />

        <StatCard
          title="SBL Physical Stock"
          value={stats.totalSblStock}
          icon={<Package size={21} />}
          description="Books currently at SBL"
        />

        <StatCard
          title="Common Godown Stock"
          value={stats.totalGodownStock}
          icon={<Warehouse size={21} />}
          description="Shared godown inventory"
        />

        <StatCard
          title="Pending Transfers"
          value={stats.incomingTransfers + stats.outgoingTransfers}
          icon={<Truck size={21} />}
          description="Incoming and outgoing transfers"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-orange-500/10 p-3 text-orange-400">
              <AlertTriangle size={21} />
            </div>
            <div>
              <p className="text-sm text-slate-400">
                Low and Out of Stock
              </p>
              <p className="mt-1 text-2xl font-bold text-white">
                {stats.lowStockBooks + stats.outOfStockBooks}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-4 text-sm">
            <span className="text-orange-300">
              Low stock: {stats.lowStockBooks}
            </span>
            <span className="text-red-300">
              Out of stock: {stats.outOfStockBooks}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-500/10 p-3 text-blue-400">
              <Truck size={21} />
            </div>
            <div>
              <p className="text-sm text-slate-400">
                Transfer Activity
              </p>
              <p className="mt-1 text-2xl font-bold text-white">
                {pendingTransfers.length}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-4 text-sm">
            <span className="text-green-300">
              Incoming: {stats.incomingTransfers}
            </span>
            <span className="text-orange-300">
              Outgoing: {stats.outgoingTransfers}
            </span>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Link
          href="/godown"
          className="group rounded-xl border border-slate-800 bg-slate-900 p-5 transition hover:border-blue-500"
        >
          <div className="flex items-center justify-between">
            <div className="rounded-lg bg-blue-500/10 p-3 text-blue-400">
              <ArrowDownToLine size={23} />
            </div>
            <span className="text-sm text-blue-400 group-hover:text-blue-300">
              Open Godown â†’
            </span>
          </div>

          <h3 className="mt-4 font-semibold text-white">
            Common Godown
          </h3>
          <p className="mt-1 text-sm text-slate-400">
            View shared stock and create transfers between godown and SBL.
          </p>
        </Link>

        <Link
          href="/inventory/receive"
          className="group rounded-xl border border-slate-800 bg-slate-900 p-5 transition hover:border-blue-500"
        >
          <div className="flex items-center justify-between">
            <div className="rounded-lg bg-green-500/10 p-3 text-green-400">
              <ArrowUpFromLine size={23} />
            </div>
            <span className="text-sm text-blue-400 group-hover:text-blue-300">
              Receive Stock â†’
            </span>
          </div>

          <h3 className="mt-4 font-semibold text-white">
            Receive New SBL Stock
          </h3>
          <p className="mt-1 text-sm text-slate-400">
            Record newly purchased books received into SBL godown stock.
          </p>
        </Link>
      </div>

      <section className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 p-5">
          <div>
            <h2 className="font-semibold text-white">
              SBL Stock Overview
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Physical quantities held at SBL only.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search books..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 py-2 pl-10 pr-3 text-sm text-white outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {loading ? (
          <p className="p-8 text-center text-sm text-slate-400">
            Loading stock...
          </p>
        ) : filteredBooks.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-400">
            No books found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-950 text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-5 py-3">Book</th>
                  <th className="px-5 py-3">Author</th>
                  <th className="px-5 py-3">SBL Stock</th>
                  <th className="px-5 py-3">Godown Stock</th>
                  <th className="px-5 py-3">Availability</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800">
                {filteredBooks.map((book) => {
                  const sblQty =
                    book.stock.find(
                      (item) => item.location === "SBL"
                    )?.quantity || 0;

                  const godownQty =
                    book.stock.find(
                      (item) => item.location === "GODOWN"
                    )?.quantity || 0;

                  return (
                    <tr key={book.id} className="hover:bg-slate-800/40">
                      <td className="px-5 py-4 font-medium text-white">
                        {book.title}
                      </td>

                      <td className="px-5 py-4 text-slate-400">
                        {book.author || "â€”"}
                      </td>

                      <td className="px-5 py-4 font-semibold text-white">
                        {sblQty}
                      </td>

                      <td className="px-5 py-4 text-slate-300">
                        {godownQty}
                      </td>

                      <td className="px-5 py-4">
                        {sblQty === 0 ? (
                          <span className="rounded-full bg-red-500/10 px-2 py-1 text-xs text-red-300">
                            Out of stock
                          </span>
                        ) : sblQty <= 5 ? (
                          <span className="rounded-full bg-orange-500/10 px-2 py-1 text-xs text-orange-300">
                            Low stock
                          </span>
                        ) : (
                          <span className="rounded-full bg-green-500/10 px-2 py-1 text-xs text-green-300">
                            Available
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-800 bg-slate-900 p-5">
        <h2 className="font-semibold text-white">
          Pending SBL Transfers
        </h2>

        <p className="mt-1 text-sm text-slate-400">
          Transfers involving the SBL stock location.
        </p>

        {pendingTransfers.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">
            No pending SBL transfers.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {pendingTransfers.map((transfer) => (
              <div
                key={transfer.id}
                className="rounded-lg border border-slate-700 bg-slate-950 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium text-white">
                    {transfer.transferNumber}
                  </span>
                  <span className="text-xs text-blue-300">
                    {transfer.status.replaceAll("_", " ")}
                  </span>
                </div>

                <p className="mt-2 text-sm text-slate-400">
                  {transfer.source} â†’ {transfer.destination}
                </p>

                <div className="mt-3 space-y-2">
                  {transfer.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap justify-between gap-2 text-xs"
                    >
                      <span className="text-slate-300">
                        {item.book.title}
                      </span>
                      <span className="text-slate-400">
                        Received {item.receivedQty} / {item.sentQty}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function StatCard({
  title,
  value,
  icon,
  description,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">{title}</p>
        <div className="text-blue-400">{icon}</div>
      </div>

      <p className="mt-3 text-3xl font-bold text-white">
        {value.toLocaleString("en-IN")}
      </p>

      <p className="mt-2 text-xs text-slate-500">{description}</p>
    </div>
  );
}

