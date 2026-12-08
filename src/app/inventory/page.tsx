
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Plus,
  PackagePlus,
  RefreshCw,
  Search,
  BookOpen,
  Boxes,
  AlertCircle,
} from "lucide-react";

type BusinessUnit = "SBD" | "SBL";

type StockRecord = {
  location: string;
  quantity: number;
  reservedQty: number;
  packedPendingDispatchQty: number;
};

type PriceRecord = {
  businessUnit: BusinessUnit;
  sellingPrice: number;
  effectiveFrom: string;
};

type Book = {
  id: string;
  title: string;
  author: string | null;
  publisher: string | null;
  edition: string | null;
  isbn: string | null;
  category: string;
  businessUnit: BusinessUnit | null;
  stock: StockRecord[];
  prices: PriceRecord[];
};

type SessionUser = {
  role: "OWNER" | "PARTNER" | "SBD_STAFF";
  canManageSbdInventory: boolean;
};

type ApiResponse = {
  success?: boolean;
  books?: Book[];
  message?: string;
};

function money(value: number | undefined) {
  if (value === undefined || !Number.isFinite(value)) {
    return "—";
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}

export default function InventoryPage() {
  const [books, setBooks] = useState<Book[]>([]);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadInventory = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [booksResponse, userResponse] = await Promise.all([
        fetch("/api/books", { cache: "no-store" }),
        fetch("/api/me", { cache: "no-store" }),
      ]);

      const userData = await userResponse.json();

      if (!userResponse.ok || !userData.user) {
        throw new Error(
          userData.message || "Unable to verify your login."
        );
      }

      setUser(userData.user);

      const booksData: ApiResponse = await booksResponse.json();

      if (!booksResponse.ok) {
        throw new Error(
          booksData.message || "Unable to load inventory."
        );
      }

      setBooks(booksData.books || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load inventory."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInventory();
  }, [loadInventory]);

  const canSeeSbd =
    user?.role === "OWNER" ||
    (user?.role === "SBD_STAFF" &&
      user.canManageSbdInventory);

  const canSeeSbl =
    user?.role === "OWNER" || user?.role === "PARTNER";

  const canAddSbd =
    user?.role === "OWNER" ||
    (user?.role === "SBD_STAFF" &&
      user.canManageSbdInventory);

  const canAddSbl =
    user?.role === "OWNER" || user?.role === "PARTNER";

  const filteredBooks = useMemo(() => {
    const value = search.trim().toLowerCase();

    if (!value) return books;

    return books.filter((book) =>
      [
        book.title,
        book.author || "",
        book.publisher || "",
        book.isbn || "",
        book.category,
        book.businessUnit || "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(value)
    );
  }, [books, search]);

  function getStock(book: Book) {
    const record = book.stock.find(
      (item) => item.location === book.businessUnit
    );

    if (!record) {
      return { quantity: 0, available: 0 };
    }

    return {
      quantity: Number(record.quantity),
      available:
        Number(record.quantity) -
        Number(record.reservedQty) -
        Number(record.packedPendingDispatchQty),
    };
  }

  function getPrice(book: Book) {
    if (!book.businessUnit) return undefined;

    const price = book.prices.find(
      (item) => item.businessUnit === book.businessUnit
    );

    return price ? Number(price.sellingPrice) : undefined;
  }

  const totalBooks = books.length;

  const sbdBooks = books.filter(
    (book) => book.businessUnit === "SBD"
  );

  const sblBooks = books.filter(
    (book) => book.businessUnit === "SBL"
  );

  const sbdUnits = sbdBooks.reduce(
    (total, book) => total + getStock(book).quantity,
    0
  );

  const sblUnits = sblBooks.reduce(
    (total, book) => total + getStock(book).quantity,
    0
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Inventory Management
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Independent SBD retail and SBL wholesale catalogues.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void loadInventory()}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-800 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>

          {canSeeSbd && (
            <Link
              href="/inventory/receive"
              className="flex items-center gap-2 rounded-lg border border-blue-700 px-4 py-2.5 text-sm text-blue-300 hover:bg-blue-950"
            >
              <PackagePlus size={17} />
              Receive SBD Stock
            </Link>
          )}

          {canAddSbd && (
            <Link
              href="/inventory/add"
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
            >
              <Plus size={17} />
              Add SBD Book
            </Link>
          )}

          {canAddSbl && (
            <Link
              href="/sbl/books/add"
              className="flex items-center gap-2 rounded-lg bg-purple-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-purple-500"
            >
              <Plus size={17} />
              Add SBL Book
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">Visible Catalogue</p>
            <BookOpen size={20} className="text-blue-400" />
          </div>
          <p className="mt-3 text-3xl font-bold text-white">
            {loading ? "—" : totalBooks}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Books accessible to your account
          </p>
        </div>

        {canSeeSbd && (
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-400">SBD Stock</p>
              <Boxes size={20} className="text-green-400" />
            </div>
            <p className="mt-3 text-3xl font-bold text-white">
              {loading ? "—" : sbdUnits}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              SBD physical units only
            </p>
          </div>
        )}

        {canSeeSbl && (
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-400">SBL Godown Stock</p>
              <Boxes size={20} className="text-purple-400" />
            </div>
            <p className="mt-3 text-3xl font-bold text-white">
              {loading ? "—" : sblUnits}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              SBL physical units only
            </p>
          </div>
        )}
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Separate Business Catalogues
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Each book belongs to one business catalogue only.
            </p>
          </div>

          <div className="flex w-full items-center gap-2 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 sm:max-w-sm">
            <Search size={17} className="text-slate-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search title, author, ISBN..."
              className="w-full bg-transparent text-sm text-white outline-none"
            />
          </div>
        </div>

        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-lg border border-red-800 bg-red-950/30 p-4 text-sm text-red-300">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-12 text-center text-sm text-slate-400">
            Loading inventory...
          </div>
        ) : filteredBooks.length === 0 ? (
          <div className="py-12 text-center">
            <BookOpen
              size={36}
              className="mx-auto text-slate-600"
            />
            <p className="mt-3 font-medium text-white">
              {books.length === 0
                ? "No books in your catalogue"
                : "No matching books found"}
            </p>
            <p className="mt-1 text-sm text-slate-400">
              {books.length === 0
                ? "Add your first book to get started."
                : "Try another search term."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-700 text-xs uppercase text-slate-400">
                  <th className="px-3 py-3">Book</th>
                  <th className="px-3 py-3">Business</th>
                  <th className="px-3 py-3">Stock</th>
                  <th className="px-3 py-3">Selling Price</th>
                  <th className="px-3 py-3">Category</th>
                </tr>
              </thead>

              <tbody>
                {filteredBooks.map((book) => {
                  const stock = getStock(book);
                  const isSbd = book.businessUnit === "SBD";

                  return (
                    <tr
                      key={book.id}
                      className="border-b border-slate-800 last:border-0 hover:bg-slate-800/40"
                    >
                      <td className="px-3 py-4">
                        <p className="font-semibold text-white">
                          {book.title}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {book.author || "Author not entered"}
                        </p>
                        {book.isbn && (
                          <p className="mt-1 text-xs text-slate-500">
                            ISBN: {book.isbn}
                          </p>
                        )}
                      </td>

                      <td className="px-3 py-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                            isSbd
                              ? "bg-green-950 text-green-300"
                              : "bg-purple-950 text-purple-300"
                          }`}
                        >
                          {isSbd ? "SBD Retail" : "SBL Wholesale"}
                        </span>
                      </td>

                      <td className="px-3 py-4">
                        <p className="font-semibold text-white">
                          {stock.quantity}
                        </p>
                        <p className="text-xs text-slate-500">
                          Available: {stock.available}
                        </p>
                      </td>

                      <td
                        className={`px-3 py-4 font-semibold ${
                          isSbd ? "text-green-300" : "text-purple-300"
                        }`}
                      >
                        {money(getPrice(book))}
                      </td>

                      <td className="px-3 py-4 text-slate-300">
                        {book.category}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-4 border-t border-slate-800 pt-3 text-xs text-slate-500">
          Showing {filteredBooks.length} of {books.length} accessible books.
          Stock and prices are shown only for each book's assigned business.
        </div>
      </div>
    </div>
  );
}

