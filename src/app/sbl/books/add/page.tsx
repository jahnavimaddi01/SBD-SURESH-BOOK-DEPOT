
"use client";

import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookPlus,
  ImagePlus,
  Loader2,
} from "lucide-react";
import Link from "next/link";

type BookForm = {
  title: string;
  author: string;
  publisher: string;
  edition: string;
  isbn: string;
  category: string;
  sblWholesalePrice: string;
};

export default function AddSblBookPage() {
  const router = useRouter();

  const [form, setForm] = useState<BookForm>({
    title: "",
    author: "",
    publisher: "",
    edition: "",
    isbn: "",
    category: "",
    sblWholesalePrice: "",
  });

  const [coverImage, setCoverImage] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function updateField(
    event: ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function formatRupees(value: number) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(value);
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const price = Number(form.sblWholesalePrice);

      if (
        !form.sblWholesalePrice.trim() ||
        !Number.isFinite(price) ||
        price <= 0 ||
        price > 100000000
      ) {
        throw new Error("Enter a valid SBL wholesale price.");
      }

      const response = await fetch("/api/books", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          businessUnit: "SBL",
          title: form.title,
          author: form.author,
          publisher: form.publisher,
          edition: form.edition,
          isbn: form.isbn,
          category: form.category,
          sblWholesalePrice: form.sblWholesalePrice,
          coverImage,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to add SBL book.");
      }

      setSuccess(
        `SBL book added successfully! Wholesale base price: ${formatRupees(price)}`
      );

      setTimeout(() => {
        router.push("/sbl/pricing");
        router.refresh();
      }, 1200);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  }

  function handlePhoto(event: ChangeEvent<HTMLInputElement>) {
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
        setError("");
      }
    };

    reader.onerror = () => {
      setError("Unable to read the selected image.");
    };

    reader.readAsDataURL(file);
  }

  const inputClass =
    "w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-blue-500";

  const labelClass =
    "mb-2 block text-sm font-medium text-slate-300";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        href="/sbl/pricing"
        className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"
      >
        <ArrowLeft size={17} />
        Back to SBL Pricing
      </Link>

      <div>
        <div className="mb-2 inline-flex rounded-full border border-emerald-700/60 bg-emerald-950/40 px-3 py-1 text-xs font-semibold text-emerald-300">
          SBL WHOLESALE CATALOGUE
        </div>

        <h1 className="text-2xl font-bold text-white">
          Add SBL Book
        </h1>

        <p className="mt-1 text-sm text-slate-400">
          Add a book independently to Suresh Book Links wholesale
          catalogue. No SBD retail pricing is required.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-xl border border-slate-800 bg-slate-900 p-6"
      >
        <section>
          <h2 className="mb-4 font-semibold text-white">
            Book Information
          </h2>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className={labelClass}>Book Title *</label>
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
              <label className={labelClass}>Author</label>
              <input
                name="author"
                value={form.author}
                onChange={updateField}
                placeholder="Author name"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Publisher</label>
              <input
                name="publisher"
                value={form.publisher}
                onChange={updateField}
                placeholder="Publisher name"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Edition</label>
              <input
                name="edition"
                value={form.edition}
                onChange={updateField}
                placeholder="e.g. 2026 Edition"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>ISBN</label>
              <input
                name="isbn"
                value={form.isbn}
                onChange={updateField}
                placeholder="ISBN (optional)"
                className={inputClass}
              />
            </div>

            <div className="sm:col-span-2">
              <label className={labelClass}>Category *</label>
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
        </section>

        <section className="border-t border-slate-800 pt-5">
          <h2 className="mb-2 font-semibold text-white">
            SBL Wholesale Pricing
          </h2>

          <p className="mb-5 text-sm text-slate-400">
            Enter the base wholesale selling price for SBL.
            Quantity-based wholesale tiers can be configured separately.
          </p>

          <div>
            <label className={labelClass}>
              SBL Wholesale Base Price (₹) *
            </label>
            <input
              name="sblWholesalePrice"
              type="number"
              min="0.01"
              max="100000000"
              step="0.01"
              value={form.sblWholesalePrice}
              onChange={updateField}
              required
              placeholder="Enter wholesale price"
              className={inputClass}
            />
          </div>
        </section>

        <section className="border-t border-slate-800 pt-5">
          <h2 className="mb-4 font-semibold text-white">
            Cover Photo
          </h2>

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
        </section>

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
            href="/sbl/pricing"
            className="rounded-lg border border-slate-700 px-5 py-3 text-sm text-slate-300 hover:bg-slate-800"
          >
            Cancel
          </Link>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="animate-spin" size={17} />
            ) : (
              <BookPlus size={17} />
            )}
            {saving ? "Saving..." : "Save SBL Book"}
          </button>
        </div>
      </form>
    </div>
  );
}
