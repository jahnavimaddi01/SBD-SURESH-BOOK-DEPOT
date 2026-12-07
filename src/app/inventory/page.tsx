
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  BookOpen,
  RefreshCw,
  Plus,
  Package,
} from "lucide-react";

type Book = {
  id: string;
  title: string;
  author: string | null;
  publisher: string | null;
  edition: string | null;
  isbn: string | null;
  category: string;
  coverImage: string | null;
  sellingPrice?: string | null;
  stock: {
    location: string;
    quantity: number;
    reservedQty: number;
    availableQty: number;
  }[];
};

export default function InventoryPage() {
  const [books, setBooks] = useState<Book[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadBooks(searchText = "") {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `/api/books?search=${encodeURIComponent(searchText)}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load books.");
      }

      setBooks(data.books || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load inventory."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBooks();
  }, []);

  const totalBooks = books.length;

  const totalStock = books.reduce(
    (total, book) =>
      total +
      book.stock.reduce((sum, item) => sum + item.availableQty, 0),
    0
  );

  const godownStock = books.reduce(
    (total, book) =>
      total +
      book.stock
        .filter((item) => item.location === "GODOWN")
        .reduce((sum, item) => sum + item.availableQty, 0),
    0
  );

  const retailStock = books.reduce(
    (total, book) =>
      total +
      book.stock
        .filter((item) => item.location === "SBD")
        .reduce((sum, item) => sum + item.availableQty, 0),
    0
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Book Inventory
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Manage your bookstore catalogue and stock.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => loadBooks(search)}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm text-white hover:bg-slate-800 disabled:opacity-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <Link
            href="/inventory/add"
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500"
          >
            <Plus size={17} />
            Add Book
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">Books in Catalogue</p>
            <BookOpen className="text-blue-400" size={21} />
          </div>
          <p className="mt-3 text-3xl font-bold text-white">
            {totalBooks}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">Available Stock Units</p>
            <Package className="text-emerald-400" size={21} />
          </div>
          <p className="mt-3 text-3xl font-bold text-white">
            {totalStock}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">Godown Stock</p>
            <Package className="text-purple-400" size={21} />
          </div>
          <p className="mt-3 text-3xl font-bold text-white">
            {godownStock}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            SBD retail stock: {retailStock}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="flex flex-1 items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 px-4 py-3">
          <Search size={19} className="text-slate-400" />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                loadBooks(search);
              }
            }}
            placeholder="Search by book name, author, publisher or ISBN..."
            className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
          />
        </div>

        <button
          onClick={() => loadBooks(search)}
          disabled={loading}
          className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50"
        >
          Search Books
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-800 bg-red-950/40 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div>
            <h2 className="font-semibold text-white">Book Catalogue</h2>
            <p className="mt-1 text-xs text-slate-500">
              Books currently registered in the database
            </p>
          </div>

          <span className="rounded-full bg-slate-800 px-3 py-1 text-xs text-slate-300">
            {totalBooks} Books
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 bg-slate-950/60 text-slate-400">
              <tr>
                <th className="px-5 py-4">Book</th>
                <th className="px-5 py-4">Category</th>
                <th className="px-5 py-4">ISBN</th>
                <th className="px-5 py-4">Available Stock</th>
                <th className="px-5 py-4">Selling Price</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-800">
              {loading ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-12 text-center text-slate-400"
                  >
                    Loading inventory...
                  </td>
                </tr>
              ) : books.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center">
                    <BookOpen
                      className="mx-auto mb-3 text-slate-500"
                      size={32}
                    />
                    <p className="text-slate-300">No books found.</p>
                    <p className="mt-1 text-xs text-slate-500">
                      Add books to your catalogue to see them here.
                    </p>
                  </td>
                </tr>
              ) : (
                books.map((book) => {
                  const available = book.stock.reduce(
                    (sum, item) => sum + item.availableQty,
                    0
                  );

                  return (
                    <tr
                      key={book.id}
                      className="transition hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          {book.coverImage ? (
                            <img
                              src={book.coverImage}
                              alt={book.title}
                              className="h-12 w-10 rounded object-cover"
                            />
                          ) : (
                            <div className="flex h-12 w-10 items-center justify-center rounded bg-slate-800">
                              <BookOpen
                                size={18}
                                className="text-slate-500"
                              />
                            </div>
                          )}

                          <div>
                            <p className="font-medium text-white">
                              {book.title}
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              {book.author || "Author not specified"}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-slate-300">
                        {book.category}
                      </td>

                      <td className="px-5 py-4 text-slate-400">
                        {book.isbn || "—"}
                      </td>

                      <td className="px-5 py-4">
                        <span className="font-semibold text-white">
                          {available}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-slate-300">
                        {book.sellingPrice
                          ? `₹${book.sellingPrice}`
                          : "—"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
