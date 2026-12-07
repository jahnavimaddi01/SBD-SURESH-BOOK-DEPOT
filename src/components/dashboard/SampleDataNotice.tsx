import { Info } from "lucide-react";

interface SampleDataNoticeProps {
  message?: string;
}

export function SampleDataNotice({
  message = "Sample Data Mode: All metrics, tables, and charts below use clearly labelled demo data for UI preview. No database is connected yet.",
}: SampleDataNoticeProps) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50/80 px-4 py-3 text-sm text-blue-950">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
      <p className="leading-relaxed">{message}</p>
    </div>
  );
}
