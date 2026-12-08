"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  RefreshCw,
  ShieldCheck,
  Clock,
  UserRound,
  FileText,
} from "lucide-react";

type AuditLog = {
  id: string;
  actorName: string;
  actorRole: string | null;
  businessUnit: string | null;
  action: string;
  entityType: string;
  entityId: string;
  description: string | null;
  beforeData: unknown;
  afterData: unknown;
  createdAt: string;
};

type AuditResponse = {
  success: boolean;
  message?: string;
  logs?: AuditLog[];
  allowedUnits?: string[];
  selectedUnit?: string;
};

function formatDate(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function prettyData(value: unknown) {
  if (value === null || value === undefined) return "No recorded details";
  return JSON.stringify(value, null, 2);
}

function actionStyle(action: string) {
  if (action === "CREATE") return "bg-blue-50 text-blue-700";
  if (action === "DELIVER" || action === "APPROVE") return "bg-green-50 text-green-700";
  if (action === "CANCEL" || action === "DELETE") return "bg-red-50 text-red-700";
  if (action === "DISPATCH") return "bg-indigo-50 text-indigo-700";
  return "bg-slate-100 text-slate-700";
}

export default function CorrectionsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [allowedUnits, setAllowedUnits] = useState<string[]>([]);
  const [unit, setUnit] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadLogs = useCallback(async (selectedUnit: string) => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `/api/audit?unit=${encodeURIComponent(selectedUnit)}`,
        { cache: "no-store" }
      );

      const data: AuditResponse = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load audit history.");
      }

      setLogs(data.logs || []);
      setAllowedUnits(data.allowedUnits || ["SBL"]);
      setUnit(data.selectedUnit || selectedUnit);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load audit history."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLogs("ALL");
  }, [loadLogs]);

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-2xl bg-[#0B1528] p-6 text-white shadow-sm sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-3 flex items-center gap-2 text-sm font-medium text-blue-300">
              <ShieldCheck className="h-4 w-4" />
              Business safety and accountability
            </div>
            <h2 className="text-2xl font-bold tracking-tight">
              Correction Centre
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
              Review recorded additions, updates, parcel changes and other
              business activities. Every entry shows who performed the action
              and when it happened.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadLogs(unit)}
            disabled={loading}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-600 bg-slate-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh history
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-semibold text-slate-900">Activity history</h3>
            <p className="mt-1 text-sm text-slate-500">
              Latest 100 recorded activities
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {allowedUnits.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => void loadLogs(item)}
                disabled={loading}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                  unit === item
                    ? "bg-blue-600 text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {item === "ALL" ? "All businesses" : item}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-16 text-center text-sm text-slate-500">
            Loading activity history...
          </div>
        ) : !error && logs.length === 0 ? (
          <div className="py-16 text-center">
            <Activity className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-3 font-medium text-slate-700">
              No activity recorded yet
            </p>
            <p className="mt-1 text-sm text-slate-500">
              New recorded activities will appear here.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {logs.map((log) => (
              <article
                key={log.id}
                className="rounded-xl border border-slate-200 p-4"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-md px-2.5 py-1 text-xs font-semibold ${actionStyle(log.action)}`}>
                        {log.action.replaceAll("_", " ")}
                      </span>
                      <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                        {log.businessUnit || "Unassigned"}
                      </span>
                      <span className="text-xs text-slate-500">
                        {log.entityType.replaceAll("_", " ")}
                      </span>
                    </div>

                    <p className="mt-3 text-sm font-semibold text-slate-900">
                      {log.description || `${log.action} ${log.entityType}`}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <UserRound className="h-3.5 w-3.5" />
                        {log.actorName} {log.actorRole ? `(${log.actorRole})` : ""}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" />
                        {formatDate(log.createdAt)}
                      </span>
                    </div>
                  </div>
                </div>

                {(log.beforeData !== null || log.afterData !== null) && (
                  <details className="mt-4 border-t border-slate-100 pt-3">
                    <summary className="flex cursor-pointer list-none items-center gap-2 text-xs font-semibold text-blue-700 hover:text-blue-900">
                      <FileText className="h-4 w-4" />
                      View recorded details
                    </summary>

                    <div className="mt-3 grid gap-3 lg:grid-cols-2">
                      <div className="min-w-0 rounded-lg bg-slate-50 p-3">
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Before
                        </p>
                        <pre className="overflow-x-auto whitespace-pre-wrap break-words text-xs leading-5 text-slate-700">
                          {prettyData(log.beforeData)}
                        </pre>
                      </div>

                      <div className="min-w-0 rounded-lg bg-blue-50/60 p-3">
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-blue-700">
                          After
                        </p>
                        <pre className="overflow-x-auto whitespace-pre-wrap break-words text-xs leading-5 text-slate-700">
                          {prettyData(log.afterData)}
                        </pre>
                      </div>
                    </div>
                  </details>
                )}

                <p className="mt-3 break-all text-[11px] text-slate-400">
                  Record ID: {log.entityId}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
