
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Users,
  UserPlus,
  Search,
  RefreshCw,
  Phone,
  MapPin,
  CreditCard,
  X,
  BookOpen,
  Mail,
} from "lucide-react";

type Customer = {
  id: string;
  name: string;
  phone: string | null;
  email?: string | null;
  address?: string | null;
  customerType: string;
  creditLimit?: number | string;
  outstanding?: number | string | null;
  isActive: boolean;
};

export default function SblCustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
  });

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/sbl/customers");
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load customers.");
      }

      setCustomers(data.customers || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load customers."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  async function addCustomer(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/sbl/customers", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: form.name.trim(),
          phone: form.phone.trim(),
          email: form.email.trim() || undefined,
          address: form.address.trim() || undefined,
          customerType: "WHOLESALE",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to add customer.");
      }

      setMessage(data.message || "Customer added successfully.");

      setForm({
        name: "",
        phone: "",
        email: "",
        address: "",
      });

      setShowForm(false);
      await loadCustomers();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to add customer."
      );
    } finally {
      setSaving(false);
    }
  }

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return customers;

    return customers.filter((customer) =>
      [
        customer.name,
        customer.phone || "",
        customer.email || "",
        customer.address || "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [customers, search]);

  const totalCustomers = customers.length;

  const activeCustomers = customers.filter(
    (customer) => customer.isActive
  ).length;

  const totalCreditLimit = customers.reduce(
    (sum, customer) => sum + Number(customer.creditLimit || 0),
    0
  );

  function money(value: number | string) {
    return `₹${Number(value).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-600/15 p-3">
              <Users className="h-6 w-6 text-blue-400" />
            </div>

            <div>
              <h1 className="text-2xl font-bold text-white">
                SBL Wholesale Customers
              </h1>

              <p className="mt-1 text-sm text-slate-400">
                Manage wholesale customers and their credit accounts.
              </p>
            </div>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={loadCustomers}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-800 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </button>

          <button
            onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-500"
          >
            {showForm ? (
              <X className="h-4 w-4" />
            ) : (
              <UserPlus className="h-4 w-4" />
            )}
            {showForm ? "Close" : "Add Customer"}
          </button>
        </div>
      </div>

      {/* Messages */}
      {message && (
        <div className="rounded-lg border border-emerald-700 bg-emerald-950/40 p-3 text-sm text-emerald-300">
          {message}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-700 bg-red-950/40 p-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-xl border border-slate-700 bg-slate-900 p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">Total customers</p>
            <Users className="h-5 w-5 text-blue-400" />
          </div>

          <p className="mt-3 text-3xl font-bold text-white">
            {totalCustomers}
          </p>
        </div>

        <div className="rounded-xl border border-slate-700 bg-slate-900 p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">Active customers</p>
            <Users className="h-5 w-5 text-emerald-400" />
          </div>

          <p className="mt-3 text-3xl font-bold text-emerald-400">
            {activeCustomers}
          </p>
        </div>

        <div className="rounded-xl border border-slate-700 bg-slate-900 p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">Combined credit limits</p>
            <CreditCard className="h-5 w-5 text-purple-400" />
          </div>

          <p className="mt-3 text-2xl font-bold text-purple-400">
            {money(totalCreditLimit)}
          </p>
        </div>
      </div>

      {/* Add customer form */}
      {showForm && (
        <section className="rounded-xl border border-slate-700 bg-slate-900 p-5">
          <h2 className="mb-5 text-lg font-semibold text-white">
            Register wholesale customer
          </h2>

          <form
            onSubmit={addCustomer}
            className="grid gap-4 md:grid-cols-2"
          >
            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Customer name *
              </label>

              <input
                required
                value={form.name}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value })
                }
                placeholder="Enter customer name"
                className="form-input"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Phone number *
              </label>

              <input
                required
                value={form.phone}
                onChange={(event) =>
                  setForm({ ...form, phone: event.target.value })
                }
                placeholder="Enter phone number"
                className="form-input"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Email address
              </label>

              <input
                type="email"
                value={form.email}
                onChange={(event) =>
                  setForm({ ...form, email: event.target.value })
                }
                placeholder="Optional email"
                className="form-input"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Customer type
              </label>

              <input
                disabled
                value="Wholesale"
                className="form-input opacity-70"
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-2 block text-sm text-slate-300">
                Billing address
              </label>

              <textarea
                rows={3}
                value={form.address}
                onChange={(event) =>
                  setForm({ ...form, address: event.target.value })
                }
                placeholder="Enter billing address"
                className="form-input resize-y"
              />
            </div>

            <div className="flex gap-3 md:col-span-2">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Customer"}
              </button>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg border border-slate-700 px-5 py-2.5 text-sm text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Customer directory */}
      <section className="rounded-xl border border-slate-700 bg-slate-900 p-5">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Customer directory
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              View customer details and open individual udhaar ledgers.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search customers..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 py-2.5 pl-10 pr-3 text-sm text-white outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-slate-400">
            Loading customers...
          </div>
        ) : filteredCustomers.length === 0 ? (
          <div className="py-12 text-center">
            <Users className="mx-auto mb-3 h-10 w-10 text-slate-600" />

            <p className="font-medium text-slate-300">
              {search ? "No matching customers found." : "No customers yet."}
            </p>

            <p className="mt-1 text-sm text-slate-500">
              Add a wholesale customer to get started.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-700 text-slate-400">
                  <th className="p-3">Customer</th>
                  <th className="p-3">Contact</th>
                  <th className="p-3">Address</th>
                  <th className="p-3">Credit limit</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredCustomers.map((customer) => (
                  <tr
                    key={customer.id}
                    className="border-b border-slate-800 text-slate-300 transition hover:bg-slate-800/40"
                  >
                    <td className="p-3">
                      <div className="font-medium text-white">
                        {customer.name}
                      </div>

                      <div className="mt-1 text-xs text-slate-500">
                        Wholesale customer
                      </div>
                    </td>

                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <Phone className="h-3.5 w-3.5 text-slate-500" />
                        {customer.phone || "—"}
                      </div>

                      {customer.email && (
                        <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                          <Mail className="h-3 w-3" />
                          {customer.email}
                        </div>
                      )}
                    </td>

                    <td className="max-w-[220px] p-3">
                      <div className="flex items-start gap-2">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
                        <span className="line-clamp-2">
                          {customer.address || "—"}
                        </span>
                      </div>
                    </td>

                    <td className="p-3 font-medium text-purple-300">
                      {money(customer.creditLimit || 0)}
                    </td>

                    <td className="p-3">
                      {customer.isActive ? (
                        <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs text-emerald-400">
                          Active
                        </span>
                      ) : (
                        <span className="rounded-full bg-red-500/10 px-3 py-1 text-xs text-red-400">
                          Inactive
                        </span>
                      )}
                    </td>

                    <td className="p-3">
                      <button
                        onClick={() => {
                          window.location.href =
                            `/sbl/customers/${customer.id}/ledger`;
                        }}
                        className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-blue-600/50 px-3 py-2 text-xs font-medium text-blue-400 transition hover:bg-blue-600 hover:text-white"
                      >
                        <BookOpen className="h-4 w-4" />
                        View Ledger
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <style jsx>{`
        .form-input {
          width: 100%;
          border: 1px solid #334155;
          border-radius: 8px;
          background: #020617;
          padding: 11px 13px;
          color: white;
          outline: none;
          font-size: 14px;
        }

        .form-input:focus {
          border-color: #3b82f6;
        }

        .form-input::placeholder {
          color: #64748b;
        }

        .form-input:disabled {
          cursor: not-allowed;
        }
      `}</style>
    </div>
  );
}
