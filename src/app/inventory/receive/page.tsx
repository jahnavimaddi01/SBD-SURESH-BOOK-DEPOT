
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  PackagePlus,
  Loader2,
  Search,
} from "lucide-react";

type Book = {
  id: string;
  title: string;
  author: string | null;
  isbn: string | null;
  category: string;
};

type SessionUser = {
  id: string;
  name: string;
  username: string;
  role: "OWNER" | "PARTNER" | "SBD_STAFF";
  canManageSbdInventory: boolean;
};

export default function ReceiveStockPage() {
  const router = useRouter();

  const [books, setBooks] = useState<Book[]>([]);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [search, setSearch] = useState("");
  const [bookId, setBookId] = useState("");
  const [location, setLocation] = useState("");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    async function loadPage() {
      try {
        setLoading(true);
        setError("");

        const [sessionResponse, booksResponse] = await Promise.all([
          fetch("/api/me", { cache: "no-store" }),
          fetch("/api/books", { cache: "no-store" }),
        ]);

        const sessionData = await sessionResponse.json();

        if (!sessionResponse.ok) {
          throw new Error(
            sessionData.message || "Please log in again."
          );
        }

        const currentUser = sessionData.user as SessionUser;

        setUser(currentUser);

        if (
          currentUser.role === "SBD_STAFF" &&
          !currentUser.canManageSbdInventory
        ) {
          throw new Error(
            "You do not have permission to receive SBD stock."
          );
        }

        setLocation(
          currentUser.role === "PARTNER" ? "SBL" : "SBD"
        );

        const booksData = await booksResponse.json();

        if (!booksResponse.ok) {
          throw new Error(
            booksData.message || "Unable to load books."
          );
        }

        setBooks(booksData.books || []);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load the stock receiving page."
        );
      } finally {
        setLoading(false);
      }
    }

    void loadPage();
  }, []);

  const filteredBooks = books.filter((book) => {
    const value = search.toLowerCase();

    return (
      book.title.toLowerCase().includes(value) ||
      (book.author || "").toLowerCase().includes(value) ||
      (book.isbn || "").toLowerCase().includes(value)
    );
  });

  const canReceiveSbd =
    user?.role === "OWNER" ||
    (user?.role === "SBD_STAFF" && user.canManageSbdInventory);

  const canReceiveSbl =
    user?.role === "OWNER" || user?.role === "PARTNER";

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      if (!user) {
        throw new Error("Your login session could not be verified.");
      }

      if (
        (location === "SBD" && !canReceiveSbd) ||
        (location === "SBL" && !canReceiveSbl)
      ) {
        throw new Error(
          "You do not have permission to receive stock at this location."
        );
      }

      const numericQuantity = Number(quantity);

      if (
        !Number.isSafeInteger(numericQuantity) ||
        numericQuantity <= 0 ||
        numericQuantity > 100000
      ) {
        throw new Error("Enter a valid whole-number quantity.");
      }

      const response = await fetch("/api/stock/receive", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          bookId,
          location,
          quantity: numericQuantity,
          reason,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to receive stock."
        );
      }

      setSuccess(
        data.message || "Stock received successfully."
      );

      setBookId("");
      setQuantity("");
      setReason("");
      setSearch("");

      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to receive stock."
      );
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-blue-500";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        href="/inventory"
        className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"
      >
        <ArrowLeft size={17} />
        Back to Inventory
      </Link>

      <div>
        <h1 className="text-2xl font-bold text-white">
          Receive Stock
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Record books physically received into SBD or SBL stock.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-xl border border-slate-800 bg-slate-900 p-6"
      >
        <div>
          <label className="mb-2 block text-sm font-medium text-slate-300">
            Search Book *
          </label>

          <div className="mb-3 flex items-center gap-3 rounded-lg border border-slate-700 bg-slate-950 px-4 py-3">
            <Search size={18} className="text-slate-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search title, author or ISBN..."
              className="w-full bg-transparent text-sm text-white outline-none"
            />
          </div>

          <select
            value={bookId}
            onChange={(event) => setBookId(event.target.value)}
            required
            disabled={loading}
            className={inputClass}
          >
            <option value="">
              {loading ? "Loading books..." : "Select a book"}
            </option>

            {filteredBooks.map((book) => (
              <option key={book.id} value={book.id}>
                {book.title}
                {book.author ? ` — ${book.author}` : ""}
              </option>
            ))}
          </select>

          {!loading && books.length === 0 && (
            <p className="mt-2 text-xs text-amber-400">
              No books found. Add a book to the catalogue first.
            </p>
          )}
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-300">
            Receive Into *
          </label>

          <select
            value={location}
            onChange={(event) => setLocation(event.target.value)}
            required
            disabled={loading}
            className={inputClass}
          >
            {canReceiveSbd && (
              <option value="SBD">
                Suresh Book Depot (SBD)
              </option>
            )}

            {canReceiveSbl && (
              <option value="SBL">
                Suresh Book Links (SBL Godown)
              </option>
            )}
          </select>

          <p className="mt-2 text-xs text-slate-400">
            SBD and SBL maintain separate stock balances.
            SBL is the wholesale godown.
          </p>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-300">
            Received Quantity *
          </label>

          <input
            type="number"
            min="1"
            max="100000"
            step="1"
            required
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
            placeholder="Enter number of books received"
            className={inputClass}
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-300">
            Reason / Notes
          </label>

          <textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            rows={3}
            placeholder="Example: Books received from supplier"
            className={inputClass}
          />
        </div>

        <div className="rounded-lg border border-blue-900 bg-blue-950/30 p-4">
          <p className="text-sm text-blue-300">
            Stock increases only after you submit this receipt.
            A stock movement record will also be created.
          </p>
        </div>

        {error && (
          <p className="rounded-lg border border-red-800 bg-red-950/40 p-3 text-sm text-red-300">
            {error}
          </p>
        )}

        {success && (
          <p className="rounded-lg border border-green-800 bg-green-950/40 p-3 text-sm text-green-300">
            {success}
          </p>
        )}

        <div className="flex justify-end gap-3 border-t border-slate-800 pt-5">
          <Link
            href="/inventory"
            className="rounded-lg border border-slate-700 px-5 py-3 text-sm text-slate-300 hover:bg-slate-800"
          >
            Cancel
          </Link>

          <button
            type="submit"
            disabled={
              saving ||
              loading ||
              !user ||
              books.length === 0 ||
              (!canReceiveSbd && !canReceiveSbl)
            }
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
          >
            {saving ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <PackagePlus size={17} />
            )}

            {saving ? "Recording..." : "Receive Stock"}
          </button>
        </div>
      </form>
    </div>
  );
}
