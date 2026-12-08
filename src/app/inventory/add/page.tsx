
"use client";

import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookPlus,
  ImagePlus,
  Loader2,
  Calculator,
} from "lucide-react";
import Link from "next/link";

type BookForm = {
  title: string;
  author: string;
  publisher: string;
  edition: string;
  isbn: string;
  category: string;
  mrp: string;
  discountPercentage: string;
};

export default function AddBookPage() {
  const router = useRouter();

  const [form, setForm] = useState<BookForm>({
    title: "",
    author: "",
    publisher: "",
    edition: "",
    isbn: "",
    category: "",
    mrp: "",
    discountPercentage: "0",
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

  const mrpValue = Number(form.mrp);
  const discountValue = Number(form.discountPercentage);

  const validMrp =
    form.mrp.trim() !== "" &&
    Number.isFinite(mrpValue) &&
    mrpValue > 0 &&
    mrpValue <= 100000000;

  const validDiscount =
    form.discountPercentage.trim() !== "" &&
    Number.isFinite(discountValue) &&
    discountValue >= 0 &&
    discountValue <= 100;

  const discountAmount =
    validMrp && validDiscount
      ? Math.round(
          (mrpValue * discountValue / 100 + Number.EPSILON) * 100
        ) / 100
      : null;

  const sbdSellingPrice =
    validMrp && validDiscount
      ? Math.round(
          (
            mrpValue -
            (mrpValue * discountValue) / 100 +
            Number.EPSILON
          ) * 100
        ) / 100
      : null;

  const validCalculatedPrice =
    sbdSellingPrice !== null && sbdSellingPrice > 0;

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
      if (!validMrp) {
        throw new Error("Enter a valid printed MRP.");
      }

      if (!validDiscount) {
        throw new Error(
          "Enter a discount percentage between 0 and 100."
        );
      }

      if (!validCalculatedPrice) {
        throw new Error(
          "The calculated SBD selling price must be greater than zero."
        );
      }

      const response = await fetch("/api/books", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          businessUnit: "SBD",
          title: form.title,
          author: form.author,
          publisher: form.publisher,
          edition: form.edition,
          isbn: form.isbn,
          category: form.category,
          mrp: form.mrp,
          discountPercentage: form.discountPercentage,
          coverImage,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to add book.");
      }

      setSuccess(
        `SBD book added successfully! Selling price: ${formatRupees(
          sbdSellingPrice
        )}`
      );

      setTimeout(() => {
        router.push("/inventory");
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
        href="/inventory"
        className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"
      >
        <ArrowLeft size={17} />
        Back to Inventory
      </Link>

      <div>
        <div className="mb-2 inline-flex rounded-full border border-blue-700/60 bg-blue-950/40 px-3 py-1 text-xs font-semibold text-blue-300">
          SBD RETAIL CATALOGUE
        </div>

        <h1 className="text-2xl font-bold text-white">
          Add SBD Book
        </h1>

        <p className="mt-1 text-sm text-slate-400">
          Add a book to Suresh Book Depot and calculate its retail
          selling price using MRP and discount.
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
            SBD Retail Pricing
          </h2>

          <p className="mb-5 text-sm text-slate-400">
            Enter the printed MRP and the discount decided by the
            owner. The final SBD selling price is calculated automatically.
          </p>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Printed MRP (₹) *</label>
              <input
                name="mrp"
                type="number"
                min="0.01"
                max="100000000"
                step="0.01"
                value={form.mrp}
                onChange={updateField}
                required
                placeholder="Example: 600"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>
                Discount Percentage (%) *
              </label>
              <input
                name="discountPercentage"
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={form.discountPercentage}
                onChange={updateField}
                required
                className={inputClass}
              />
            </div>
          </div>

          <div className="mt-5 rounded-xl border border-blue-800/70 bg-blue-950/30 p-5">
            <div className="mb-4 flex items-center gap-2 text-blue-300">
              <Calculator size={19} />
              <h3 className="font-semibold">
                Automatic Price Calculation
              </h3>
            </div>

            {validMrp && validDiscount ? (
              <div className="space-y-3">
                <div className="flex justify-between gap-3 text-sm">
                  <span className="text-slate-400">Printed MRP</span>
                  <span className="font-medium text-white">
                    {formatRupees(mrpValue)}
                  </span>
                </div>

                <div className="flex justify-between gap-3 text-sm">
                  <span className="text-slate-400">
                    Discount ({discountValue}%)
                  </span>
                  <span className="font-medium text-red-300">
                    - {formatRupees(discountAmount ?? 0)}
                  </span>
                </div>

                <div className="border-t border-blue-800/70 pt-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="font-semibold text-white">
                      Final SBD Selling Price
                    </span>
                    <span className="text-2xl font-bold text-green-400">
                      {formatRupees(sbdSellingPrice ?? 0)}
                    </span>
                  </div>
                </div>

                {!validCalculatedPrice && (
                  <p className="text-xs text-red-300">
                    The final selling price must be greater than zero.
                  </p>
                )}
              </div>
            ) : (
              <p className="text-sm text-slate-400">
                Enter a valid MRP and discount to see the final SBD
                selling price here.
              </p>
            )}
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
            href="/inventory"
            className="rounded-lg border border-slate-700 px-5 py-3 text-sm text-slate-300 hover:bg-slate-800"
          >
            Cancel
          </Link>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="animate-spin" size={17} />
            ) : (
              <BookPlus size={17} />
            )}
            {saving ? "Saving..." : "Save SBD Book"}
          </button>
        </div>
      </form>
    </div>
  );
}
