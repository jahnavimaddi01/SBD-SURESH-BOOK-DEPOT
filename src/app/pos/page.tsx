
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  Plus,
  Minus,
  Trash2,
  RefreshCw,
  ReceiptText,
  ShoppingCart,
  Wallet,
  Banknote,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  Printer,
} from "lucide-react";

type Book = {
  id: string;
  title: string;
  author: string | null;
  publisher: string | null;
  edition: string | null;
  isbn: string | null;
  category: string;
  sellingPrice: number | null;
  stockQuantity: number;
  availableQuantity: number;
};

type CartItem = {
  book: Book;
  quantity: number;
};

type Invoice = {
  id: string;
  invoiceNumber: string | null;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  items: Array<{
    bookTitle: string;
    quantity: number;
    unitPrice: number;
    totalAmount: number;
  }>;
  createdAt: string;
};

function money(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}

export default function PosPage() {
  const [books, setBooks] = useState<Book[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "UPI">("CASH");
  const [transactionReference, setTransactionReference] = useState("");
  const [deliveryRequired, setDeliveryRequired] = useState(false);
  const [deliveryCustomerName, setDeliveryCustomerName] = useState("");
  const [deliveryCustomerPhone, setDeliveryCustomerPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [loading, setLoading] = useState(true);
  const [billing, setBilling] = useState(false);
  const [error, setError] = useState("");
  const [invoice, setInvoice] = useState<Invoice | null>(null);

  const loadBooks = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/pos", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load SBD books.");
      }

      setBooks(data.books || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load books."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBooks();
  }, [loadBooks]);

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
      ]
        .join(" ")
        .toLowerCase()
        .includes(value)
    );
  }, [books, search]);

  const subtotal = useMemo(
    () =>
      cart.reduce(
        (total, item) =>
          total +
          (item.book.sellingPrice || 0) * item.quantity,
        0
      ),
    [cart]
  );

  const totalItems = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  function addToCart(book: Book) {
    setError("");
    setInvoice(null);

    if (
      book.sellingPrice === null ||
      !Number.isFinite(book.sellingPrice) ||
      book.sellingPrice <= 0
    ) {
      setError(`No valid SBD selling price for "${book.title}".`);
      return;
    }

    if (book.availableQuantity <= 0) {
      setError(`"${book.title}" is out of available SBD stock.`);
      return;
    }

    setCart((current) => {
      const existing = current.find(
        (item) => item.book.id === book.id
      );

      if (existing) {
        if (existing.quantity >= book.availableQuantity) {
          setError(`Only ${book.availableQuantity} units available for "${book.title}".`);
          return current;
        }

        return current.map((item) =>
          item.book.id === book.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...current, { book, quantity: 1 }];
    });
  }

  function changeQuantity(bookId: string, change: number) {
    setCart((current) =>
      current
        .map((item) => {
          if (item.book.id !== bookId) return item;

          return {
            ...item,
            quantity: Math.min(
              item.book.availableQuantity,
              item.quantity + change
            ),
          };
        })
        .filter((item) => item.quantity > 0)
    );
  }

  function removeFromCart(bookId: string) {
    setCart((current) =>
      current.filter((item) => item.book.id !== bookId)
    );
  }

  async function completeBill() {
    if (cart.length === 0) {
      setError("Add at least one book to the bill.");
      return;
    }

    if (
      paymentMethod === "UPI" &&
      !transactionReference.trim()
    ) {
      setError("Enter the UPI transaction reference.");
      return;
    }

    if (deliveryRequired) {
      if (!deliveryCustomerName.trim()) {
        setError("Enter the delivery customer's name.");
        return;
      }

      if (!deliveryCustomerPhone.trim()) {
        setError("Enter the delivery customer's phone number.");
        return;
      }

      if (!deliveryAddress.trim()) {
        setError("Enter the delivery address.");
        return;
      }
    }

    setBilling(true);
    setError("");

    try {
      const response = await fetch("/api/pos", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          paymentMethod,
          transactionReference:
            paymentMethod === "UPI"
              ? transactionReference.trim()
              : "",
          deliveryRequired,
          customerName: deliveryRequired ? deliveryCustomerName.trim() : null,
          customerPhone: deliveryRequired ? deliveryCustomerPhone.trim() : null,
          deliveryAddress: deliveryRequired ? deliveryAddress.trim() : null,
          items: cart.map((item) => ({
            bookId: item.book.id,
            quantity: item.quantity,
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to complete bill.");
      }

      setInvoice(data.invoice);
      setCart([]);
      setTransactionReference("");
      setDeliveryRequired(false);
      setDeliveryCustomerName("");
      setDeliveryCustomerPhone("");
      setDeliveryAddress("");

      await loadBooks();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Billing failed. Please try again."
      );
    } finally {
      setBilling(false);
    }
  }

  function printInvoice() {
    window.print();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-white">
            SBD Retail Billing
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Suresh Book Depot Â· Retail Counter
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadBooks()}
          disabled={loading || billing}
          className="flex items-center justify-center gap-2 rounded-lg border border-slate-700 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-800 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          Refresh Books
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-800 bg-red-950/30 p-4 text-sm text-red-300">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {invoice && (
        <div className="rounded-xl border border-green-700 bg-green-950/20 p-5">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <CheckCircle2
                size={26}
                className="text-green-400"
              />
              <div>
                <h2 className="text-lg font-bold text-green-300">
                  Bill completed successfully!
                </h2>
                <p className="mt-1 text-sm text-slate-300">
                  Invoice: {invoice.invoiceNumber || invoice.orderNumber}
                </p>
                <p className="mt-1 text-sm text-white">
                  Total: {money(Number(invoice.totalAmount))}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={printInvoice}
              className="flex items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-500"
            >
              <Printer size={17} />
              Print Invoice
            </button>
          </div>

          <div
            id="sbd-invoice-print"
            className="mt-5 rounded-lg bg-white p-5 text-slate-900"
          >
            <div className="text-center">
              <h2 className="text-xl font-bold">
                SURESH BOOK DEPOT
              </h2>
              <p className="text-xs">Since 1977</p>
              <p className="mt-3 text-sm font-semibold">
                RETAIL SALES RECEIPT
              </p>
            </div>

            <div className="my-4 border-t border-dashed border-slate-400" />

            <div className="flex justify-between gap-2 text-sm">
              <span>Invoice</span>
              <strong>
                {invoice.invoiceNumber || invoice.orderNumber}
              </strong>
            </div>

            <div className="mt-1 flex justify-between gap-2 text-sm">
              <span>Date</span>
              <span>
                {new Date(invoice.createdAt).toLocaleString("en-IN")}
              </span>
            </div>

            <div className="my-4 border-t border-slate-300" />

            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-300">
                  <th className="py-2 text-left">Book</th>
                  <th className="py-2 text-right">Qty</th>
                  <th className="py-2 text-right">Price</th>
                  <th className="py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.map((item, index) => (
                  <tr key={`${item.bookTitle}-${index}`}>
                    <td className="py-2 pr-2">{item.bookTitle}</td>
                    <td className="py-2 text-right">{item.quantity}</td>
                    <td className="py-2 text-right">
                      {money(Number(item.unitPrice))}
                    </td>
                    <td className="py-2 text-right">
                      {money(Number(item.totalAmount))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="my-4 border-t border-slate-300" />

            <div className="flex justify-between text-sm">
              <span>Subtotal</span>
              <span>{money(Number(invoice.subtotal))}</span>
            </div>
            <div className="mt-2 flex justify-between text-sm">
              <span>Payment</span>
              <span>{invoice.paymentMethod}</span>
            </div>
            <div className="mt-3 flex justify-between text-lg font-bold">
              <span>Total</span>
              <span>{money(Number(invoice.totalAmount))}</span>
            </div>

            <p className="mt-5 text-center text-xs">
              Thank you for shopping with us!
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_420px]">
        <section className="min-w-0 rounded-xl border border-slate-800 bg-slate-900 p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-white">
                SBD Book Catalogue
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Only SBD books and SBD selling prices
              </p>
            </div>
            <BookOpen size={22} className="text-blue-400" />
          </div>

          <div className="mb-4 flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950 px-3 py-3">
            <Search size={18} className="text-slate-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search book title, author or ISBN..."
              className="w-full bg-transparent text-sm text-white outline-none"
            />
          </div>

          {loading ? (
            <div className="py-12 text-center text-sm text-slate-400">
              Loading SBD books...
            </div>
          ) : filteredBooks.length === 0 ? (
            <div className="py-12 text-center">
              <BookOpen
                size={34}
                className="mx-auto text-slate-600"
              />
              <p className="mt-3 text-sm text-slate-300">
                No SBD books found.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Add books to the SBD catalogue with an active selling price.
              </p>
            </div>
          ) : (
            <div className="max-h-[650px] space-y-2 overflow-y-auto pr-1">
              {filteredBooks.map((book) => {
                const alreadyInCart = cart.find(
                  (item) => item.book.id === book.id
                );

                const outOfStock =
                  book.availableQuantity <= 0;

                return (
                  <div
                    key={book.id}
                    className="flex flex-col justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950/60 p-3 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-white">
                        {book.title}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {book.author || "Author not entered"}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-3 text-xs">
                        <span className="font-semibold text-green-300">
                          {book.sellingPrice === null
                            ? "Price not set"
                            : money(book.sellingPrice)}
                        </span>
                        <span className={
                          outOfStock
                            ? "text-red-400"
                            : "text-slate-400"
                        }>
                          Available: {book.availableQuantity}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => addToCart(book)}
                      disabled={outOfStock || loading}
                      className="flex shrink-0 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
                    >
                      <Plus size={16} />
                      {alreadyInCart ? "Add One More" : "Add"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="h-fit rounded-xl border border-slate-800 bg-slate-900 p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-white">
                Current Bill
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                {totalItems} book unit(s)
              </p>
            </div>
            <ShoppingCart size={22} className="text-blue-400" />
          </div>

          {cart.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-700 py-10 text-center">
              <ShoppingCart
                size={30}
                className="mx-auto text-slate-600"
              />
              <p className="mt-3 text-sm text-slate-400">
                Your bill is empty.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Add books from the catalogue.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {cart.map((item) => (
                <div
                  key={item.book.id}
                  className="rounded-lg border border-slate-800 bg-slate-950/60 p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white">
                        {item.book.title}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {money(item.book.sellingPrice || 0)} each
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.book.id)}
                      className="rounded p-1 text-red-400 hover:bg-red-950"
                      aria-label="Remove book"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          changeQuantity(item.book.id, -1)
                        }
                        className="rounded-md border border-slate-700 p-1.5 text-white hover:bg-slate-800"
                        aria-label="Decrease quantity"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="min-w-5 text-center text-sm font-semibold text-white">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          changeQuantity(item.book.id, 1)
                        }
                        disabled={
                          item.quantity >=
                          item.book.availableQuantity
                        }
                        className="rounded-md border border-slate-700 p-1.5 text-white hover:bg-slate-800 disabled:opacity-30"
                        aria-label="Increase quantity"
                      >
                        <Plus size={14} />
                      </button>
                    </div>

                    <span className="font-semibold text-white">
                      {money(
                        (item.book.sellingPrice || 0) *
                          item.quantity
                      )}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="my-5 border-t border-slate-700" />

          <div className="flex justify-between text-sm text-slate-400">
            <span>Subtotal</span>
            <span>{money(subtotal)}</span>
          </div>

          <div className="mt-3 flex justify-between text-sm text-slate-400">
            <span>GST</span>
            <span>{money(0)}</span>
          </div>

          <div className="mt-3 flex justify-between text-lg font-bold text-white">
            <span>Bill Total</span>
            <span>{money(subtotal)}</span>
          </div>

          <div className="my-5 border-t border-slate-700" />

          <h3 className="mb-3 text-sm font-semibold text-white">
            Payment Method
          </h3>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setPaymentMethod("CASH")}
              className={`flex items-center justify-center gap-2 rounded-lg border p-3 text-sm font-semibold ${
                paymentMethod === "CASH"
                  ? "border-green-500 bg-green-950/40 text-green-300"
                  : "border-slate-700 text-slate-400 hover:bg-slate-800"
              }`}
            >
              <Banknote size={17} />
              Cash
            </button>

            <button
              type="button"
              onClick={() => setPaymentMethod("UPI")}
              className={`flex items-center justify-center gap-2 rounded-lg border p-3 text-sm font-semibold ${
                paymentMethod === "UPI"
                  ? "border-blue-500 bg-blue-950/40 text-blue-300"
                  : "border-slate-700 text-slate-400 hover:bg-slate-800"
              }`}
            >
              <Wallet size={17} />
              UPI
            </button>
          </div>

          {paymentMethod === "UPI" && (
            <div className="mt-4">
              <label className="mb-2 block text-xs font-medium text-slate-300">
                UPI Transaction Reference
              </label>
              <input
                value={transactionReference}
                onChange={(event) =>
                  setTransactionReference(event.target.value)
                }
                placeholder="Enter UTR / transaction reference"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-3 text-sm text-white outline-none focus:border-blue-500"
              />
              <p className="mt-1 text-xs text-slate-500">
                Confirm that the payment has been received before billing.
              </p>
            </div>
          )}

          <div className="my-5 border-t border-slate-700" />

          <div className="rounded-lg border border-slate-700 bg-slate-950/50 p-4">
            <label className="flex cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={deliveryRequired}
                onChange={(event) => setDeliveryRequired(event.target.checked)}
                disabled={billing}
                className="h-4 w-4 accent-blue-500"
              />
              <span className="text-sm font-semibold text-white">
                Customer requires delivery
              </span>
            </label>

            <p className="mt-1 text-xs text-slate-400">
              Leave unchecked for normal walk-in purchases.
            </p>

            {deliveryRequired && (
              <div className="mt-4 space-y-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-300">
                    Customer Name *
                  </label>
                  <input
                    value={deliveryCustomerName}
                    onChange={(event) => setDeliveryCustomerName(event.target.value)}
                    placeholder="Enter customer name"
                    disabled={billing}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs text-slate-300">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    value={deliveryCustomerPhone}
                    onChange={(event) => setDeliveryCustomerPhone(event.target.value)}
                    placeholder="Enter phone number"
                    disabled={billing}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs text-slate-300">
                    Delivery Address *
                  </label>
                  <textarea
                    value={deliveryAddress}
                    onChange={(event) => setDeliveryAddress(event.target.value)}
                    placeholder="Enter complete delivery address"
                    rows={3}
                    disabled={billing}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => void completeBill()}
            disabled={
              billing ||
              loading ||
              cart.length === 0
            }
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-3 font-semibold text-white hover:bg-green-500 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
          >
            {billing ? (
              <>
                <RefreshCw size={18} className="animate-spin" />
                Completing Bill...
              </>
            ) : (
              <>
                <ReceiptText size={18} />
                Complete Bill Â· {money(subtotal)}
              </>
            )}
          </button>

          <p className="mt-3 text-center text-xs text-slate-500">
            SBD stock only Â· Final selling price Â· No GST calculation
          </p>
        </section>
      </div>

      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden !important;
          }

          #sbd-invoice-print,
          #sbd-invoice-print * {
            visibility: visible !important;
          }

          #sbd-invoice-print {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            padding: 24px;
            color: black !important;
            background: white !important;
          }
        }
      `}</style>
    </div>
  );
}

