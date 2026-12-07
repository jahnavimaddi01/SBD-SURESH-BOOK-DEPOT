import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowLeft, CheckCircle2, Layers } from "lucide-react";
import type { ModulePreviewConfig } from "@/data/sampleDashboardData";
import { SampleDataNotice } from "./SampleDataNotice";

interface ModulePlaceholderProps {
  config: ModulePreviewConfig;
  icon: LucideIcon;
}

export function ModulePlaceholder({
  config,
  icon: Icon,
}: ModulePlaceholderProps) {
  return (
    <div className="space-y-6">
      <SampleDataNotice message={config.stageNote} />

      {/* Module Header Banner */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
              <Icon className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-bold tracking-tight text-slate-900">
                  {config.title}
                </h2>
                <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                  Module Preview
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-600">{config.subtitle}</p>
            </div>
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Overview</span>
          </Link>
        </div>

        {/* Sample Highlight Cards */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {config.highlights.map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
            >
              <p className="text-xs font-medium text-slate-500">{item.label}</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {item.value}
              </p>
              <p className="mt-1 text-xs text-slate-500">{item.note}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Planned Capabilities Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2">
          <Layers className="h-5 w-5 text-blue-600" />
          <h3 className="text-base font-semibold text-slate-900">
            Planned Capabilities for {config.title}
          </h3>
        </div>
        <p className="mt-1 text-sm text-slate-500">
          This route is wired into the navigation shell and ready to be built
          out once MySQL + Prisma are connected in upcoming stages.
        </p>

        <ul className="mt-4 space-y-3">
          {config.plannedFeatures.map((feature) => (
            <li
              key={feature}
              className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3 text-sm text-slate-700"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
