"use client";

import { BarChart3 } from "lucide-react";

export interface DailyPoint {
  date: string;
  label: string;
  count: number;
}

export function RegistrationsChart({ data }: { data: DailyPoint[] }) {
  if (data.length === 0) {
    return (
      <div className="flex h-48 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-center">
        <BarChart3 className="h-8 w-8 text-slate-300" />
        <p className="mt-2 text-sm text-slate-500">
          Registrations-over-time chart will appear once participants register.
        </p>
      </div>
    );
  }

  const maxCount = Math.max(...data.map((d) => d.count), 1);

  return (
    <div className="space-y-3">
      <div className="flex items-end gap-2 overflow-x-auto pb-2 pt-6" style={{ minHeight: "180px" }}>
        {data.map((point) => {
          const heightPct = Math.max(8, Math.round((point.count / maxCount) * 100));
          return (
            <div
              key={point.date}
              className="group flex min-w-[44px] flex-1 flex-col items-center gap-1.5"
            >
              <span className="text-xs font-semibold text-slate-700">
                {point.count}
              </span>
              <div className="flex h-28 w-full items-end justify-center">
                <div
                  className="w-full max-w-[36px] rounded-t-md bg-indigo-500 transition-all group-hover:bg-indigo-600"
                  style={{ height: `${heightPct}%` }}
                  title={`${point.label}: ${point.count} registration(s)`}
                />
              </div>
              <span className="whitespace-nowrap text-[11px] text-slate-500">
                {point.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
