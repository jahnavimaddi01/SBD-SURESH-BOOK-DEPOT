
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, BookPlus, ImagePlus, Loader2 } from "lucide-react";
import Link from "next/link";

export default function AddBookPage() {
  const router = useRouter();

  const [form, setForm] = useState({
    title: "",
    author: "",
    publisher: "",
    edition: "",
    isbn: "",
    category: "",
    sbdSellingPrice: "",
    sblWholesalePrice: "",
  });

  const [coverImage, setCoverImage] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function updateField(
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/books", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, coverImage }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to add book.");
      }

      setSuccess("Book added successfully!");

      setTimeout(() => {
        router.push("/inventory");
        router.refresh();
      }, 700);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handlePhoto(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select an image file.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be less than 5 MB.");
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === "string") {
        setCoverImage(reader.result);
      }
    };

    reader.readAsDataURL(file);
  }

  const inputClass =
    "w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-blue-500";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        href="/inventory"
        className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"
      >
        <ArrowLeft size={17} />
        Back to Inventory
      </Link>

      <div>
        <h1 className="text-2xl font-bold text-white">Add New Book</h1>
        <p className="mt-1 text-sm text-slate-400">
          Add one book to the shared catalogue and set separate business prices.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-xl border border-slate-800 bg-slate-900 p-6"
      >
        <div>
          <h2 className="mb-4 font-semibold text-white">Book Information</h2>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-2 block text-sm text-slate-300">
                Book Title *
              </label>
              <input
                name="title"
                value={form.title}
                onChange={updateField}
                required
                maxLength={250}
                placeholder="Enter book title"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Author
              </label>
              <input
                name="author"
                value={form.author}
                onChange={updateField}
                placeholder="Author name"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Publisher
              </label>
              <input
                name="publisher"
                value={form.publisher}
                onChange={updateField}
                placeholder="Publisher name"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Edition
              </label>
              <input
                name="edition"
                value={form.edition}
                onChange={updateField}
                placeholder="e.g. 2026 Edition"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">
                ISBN
              </label>
              <input
                name="isbn"
                value={form.isbn}
                onChange={updateField}
                placeholder="Enter ISBN (optional)"
                className={inputClass}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-2 block text-sm text-slate-300">
                Category *
              </label>
              <select
                name="category"
                value={form.category}
                onChange={updateField}
                required
                className={inputClass}
              >
                <option value="">Select category</option>
                <option value="School Textbooks">School Textbooks</option>
                <option value="College Books">College Books</option>
                <option value="Competitive Exams">Competitive Exams</option>
                <option value="Notebooks & Stationery">Notebooks & Stationery</option>
                <option value="Children's Books">Children's Books</option>
                <option value="General Books">General Books</option>
                <option value="Novels">Novels</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-800 pt-5">
          <h2 className="mb-4 font-semibold text-white">Business Prices</h2>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm text-slate-300">
                SBD Retail Selling Price (₹)
              </label>
              <input
                name="sbdSellingPrice"
                type="number"
                min="0"
                step="0.01"
                value={form.sbdSellingPrice}
                onChange={updateField}
                placeholder="Enter SBD price"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">
                SBL Wholesale Base Price (₹)
              </label>
              <input
                name="sblWholesalePrice"
                type="number"
                min="0"
                step="0.01"
                value={form.sblWholesalePrice}
                onChange={updateField}
                placeholder="Enter SBL base price"
                className={inputClass}
              />
            </div>
          </div>

          <p className="mt-3 text-xs text-slate-500">
            SBL quantity-based wholesale tiers can be configured separately.
            Leave a price blank if it has not been decided.
          </p>
        </div>

        <div className="border-t border-slate-800 pt-5">
          <h2 className="mb-4 font-semibold text-white">Cover Photo</h2>

          <div className="flex flex-wrap items-center gap-5">
            <div className="flex h-36 w-28 items-center justify-center overflow-hidden rounded-lg border border-dashed border-slate-600 bg-slate-950">
              {coverImage ? (
                <img
                  src={coverImage}
                  alt="Book cover preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                <ImagePlus className="text-slate-500" size={32} />
              )}
            </div>

            <div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm text-white hover:bg-slate-800">
                <ImagePlus size={17} />
                Choose Photo
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhoto}
                  className="hidden"
                />
              </label>
              <p className="mt-2 text-xs text-slate-500">
                JPG, PNG or WebP. Maximum 5 MB.
              </p>
            </div>
          </div>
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

        <div className="flex flex-wrap justify-end gap-3 border-t border-slate-800 pt-5">
          <Link
            href="/inventory"
            className="rounded-lg border border-slate-700 px-5 py-3 text-sm text-slate-300 hover:bg-slate-800"
          >
            Cancel
          </Link>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="animate-spin" size={17} />
            ) : (
              <BookPlus size={17} />
            )}
            {saving ? "Saving..." : "Save Book"}
          </button>
        </div>
      </form>
    </div>
  );
}
