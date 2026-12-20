import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  icon,
  delta,
  tone = "blue",
  invertDelta = false,
}: {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  delta?: string;
  tone?: "blue" | "green" | "amber" | "red" | "slate";
  invertDelta?: boolean;
}) {
  const numericDelta = delta ? parseFloat(delta.replace(/[^0-9.-]/g, "")) : null;
  let deltaClass = "text-slate-500";
  if (numericDelta !== null && !isNaN(numericDelta)) {
    const good = invertDelta ? numericDelta < 0 : numericDelta > 0;
    deltaClass = numericDelta === 0 ? "text-slate-500" : good ? "text-emerald-600" : "text-red-600";
  }
  const iconTone: Record<string, string> = {
    blue: "bg-signal-50 text-signal-600 ring-signal-100",
    green: "bg-emerald-50 text-emerald-600 ring-emerald-100",
    amber: "bg-coral-50 text-coral-600 ring-coral-100",
    red: "bg-red-50 text-red-600 ring-red-100",
    slate: "bg-slate-100 text-slate-600 ring-slate-200",
  };
  const dot: Record<string, string> = {
    blue: "bg-signal-500",
    green: "bg-emerald-500",
    amber: "bg-coral-500",
    red: "bg-red-500",
    slate: "bg-slate-400",
  };

  return (
    <div className="card-hover group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_0_rgba(11,16,36,0.04),0_8px_24px_-16px_rgba(11,16,36,0.18)]">
      <div className="flex items-center justify-between">
        <span className={cn("flex h-9 w-9 items-center justify-center rounded-xl ring-1 transition-transform duration-300 group-hover:-rotate-6", iconTone[tone])}>
          {icon}
        </span>
        <span className={cn("h-1.5 w-1.5 rounded-full", dot[tone])} aria-hidden />
      </div>
      <p className="mt-5 font-display text-3xl font-semibold tracking-tight text-slate-900">{value}</p>
      <p className="mt-1 text-xs font-medium text-slate-500">{label}</p>
      {delta && <p className={cn("mt-1 text-[11px] font-semibold", deltaClass)}>{delta} vs last week</p>}
    </div>
  );
}
