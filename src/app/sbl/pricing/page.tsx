
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Tags,
  Search,
  RefreshCw,
  Plus,
  Trash2,
  Save,
} from "lucide-react";

type Book = {
  id: string;
  title: string;
  author?: string | null;
};

type Tier = {
  id: string;
  bookId: string;
  minQuantity: number;
  maxQuantity: number | null;
  price: number;
};

export default function SblPricingPage() {
  const [books, setBooks] = useState<Book[]>([]);
  const [tiers, setTiers] = useState<Tier[]>([]);
  const [selectedBook, setSelectedBook] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [newTier, setNewTier] = useState({
    minQuantity: "1",
    maxQuantity: "",
    price: "",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [bookResponse, tierResponse] = await Promise.all([
        fetch("/api/books"),
        fetch("/api/sbl/pricing"),
      ]);

      const bookData = await bookResponse.json();
      const tierData = await tierResponse.json();

      if (!bookResponse.ok) {
        throw new Error(bookData.message || "Unable to load books.");
      }

      if (!tierResponse.ok) {
        throw new Error(tierData.message || "Unable to load pricing.");
      }

      setBooks(bookData.books || []);
      setTiers(tierData.tiers || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load pricing."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const bookTiers = tiers
    .filter((tier) => tier.bookId === selectedBook)
    .sort((a, b) => a.minQuantity - b.minQuantity);

  const filteredBooks = books.filter((book) =>
    book.title.toLowerCase().includes(search.toLowerCase())
  );

  const addTier = async () => {
    setError("");
    setMessage("");

    const minQuantity = Number(newTier.minQuantity);
    const maxQuantity = newTier.maxQuantity
      ? Number(newTier.maxQuantity)
      : null;
    const price = Number(newTier.price);

    if (!selectedBook) {
      setError("Select a book first.");
      return;
    }

    if (
      !Number.isSafeInteger(minQuantity) ||
      minQuantity < 1 ||
      (maxQuantity !== null &&
        (!Number.isSafeInteger(maxQuantity) ||
          maxQuantity < minQuantity)) ||
      !Number.isFinite(price) ||
      price <= 0
    ) {
      setError("Enter valid quantity limits and a positive price.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch("/api/sbl/pricing", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          bookId: selectedBook,
          minQuantity,
          maxQuantity,
          price,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save pricing.");
      }

      setMessage("Wholesale price tier saved.");
      setNewTier({
        minQuantity: "1",
        maxQuantity: "",
        price: "",
      });

      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save pricing."
      );
    } finally {
      setSaving(false);
    }
  };

  const deleteTier = async (tierId: string) => {
    if (!window.confirm("Delete this wholesale price tier?")) {
      return;
    }

    setError("");
    setMessage("");

    try {
      const response = await fetch(`/api/sbl/pricing/${tierId}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete tier.");
      }

      setMessage("Price tier deleted.");
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete tier."
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-sm text-blue-400">
            <Tags size={17} />
            Suresh Book Links
          </div>
          <h1 className="mt-2 text-2xl font-bold text-white">
            Wholesale Pricing
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Set separate quantity-based prices for SBL customers.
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

      <section className="rounded-xl border border-slate-800 bg-slate-900 p-5">
        <h2 className="font-semibold text-white">Select a Book</h2>

        <div className="relative mt-4">
          <Search
            size={17}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
          />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search book title..."
            className="w-full rounded-lg border border-slate-700 bg-slate-950 py-3 pl-10 pr-3 text-sm text-white outline-none focus:border-blue-500"
          />
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {filteredBooks.map((book) => (
            <button
              key={book.id}
              onClick={() => setSelectedBook(book.id)}
              className={`rounded-lg border p-3 text-left ${
                selectedBook === book.id
                  ? "border-blue-500 bg-blue-500/10"
                  : "border-slate-700 bg-slate-950 hover:border-slate-500"
              }`}
            >
              <p className="font-medium text-white">{book.title}</p>
              <p className="mt-1 text-xs text-slate-400">
                {book.author || "Author not specified"}
              </p>
            </button>
          ))}
        </div>
      </section>

      {selectedBook && (
        <>
          <section className="rounded-xl border border-slate-800 bg-slate-900 p-5">
            <div className="flex items-center gap-2">
              <Plus size={18} className="text-blue-400" />
              <h2 className="font-semibold text-white">
                Add Wholesale Price Tier
              </h2>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <Field label="Minimum Quantity">
                <input
                  type="number"
                  min="1"
                  value={newTier.minQuantity}
                  onChange={(event) =>
                    setNewTier({
                      ...newTier,
                      minQuantity: event.target.value,
                    })
                  }
                  className="pricing-input"
                />
              </Field>

              <Field label="Maximum Quantity (blank = unlimited)">
                <input
                  type="number"
                  min="1"
                  value={newTier.maxQuantity}
                  onChange={(event) =>
                    setNewTier({
                      ...newTier,
                      maxQuantity: event.target.value,
                    })
                  }
                  placeholder="Unlimited"
                  className="pricing-input"
                />
              </Field>

              <Field label="Wholesale Price (₹)">
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={newTier.price}
                  onChange={(event) =>
                    setNewTier({
                      ...newTier,
                      price: event.target.value,
                    })
                  }
                  placeholder="Enter price"
                  className="pricing-input"
                />
              </Field>
            </div>

            <button
              onClick={addTier}
              disabled={saving}
              className="mt-5 flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
            >
              <Save size={17} />
              {saving ? "Saving..." : "Save Price Tier"}
            </button>
          </section>

          <section className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
            <div className="border-b border-slate-800 p-5">
              <h2 className="font-semibold text-white">
                Existing Wholesale Tiers
              </h2>
            </div>

            {bookTiers.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-400">
                No wholesale tiers configured for this book.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-950 text-xs uppercase text-slate-400">
                    <tr>
                      <th className="px-5 py-3">Minimum Qty</th>
                      <th className="px-5 py-3">Maximum Qty</th>
                      <th className="px-5 py-3">Wholesale Price</th>
                      <th className="px-5 py-3">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {bookTiers.map((tier) => (
                      <tr key={tier.id}>
                        <td className="px-5 py-4 text-white">
                          {tier.minQuantity}
                        </td>
                        <td className="px-5 py-4 text-slate-300">
                          {tier.maxQuantity ?? "Unlimited"}
                        </td>
                        <td className="px-5 py-4 font-semibold text-green-300">
                          ₹{Number(tier.price).toFixed(2)}
                        </td>
                        <td className="px-5 py-4">
                          <button
                            onClick={() => deleteTier(tier.id)}
                            className="rounded-lg p-2 text-red-400 hover:bg-red-500/10"
                            title="Delete tier"
                          >
                            <Trash2 size={17} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      <style jsx>{`
        .pricing-input {
          width: 100%;
          margin-top: 6px;
          border: 1px solid #334155;
          border-radius: 8px;
          background: #020617;
          padding: 11px 12px;
          color: white;
          outline: none;
        }
        .pricing-input:focus {
          border-color: #3b82f6;
        }
      `}</style>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-sm text-slate-300">
      {label}
      {children}
    </label>
  );
}
