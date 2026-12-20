import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "outline";
  size?: "sm" | "md" | "icon";
}

const variants = {
  primary:
    "bg-signal-500 text-ink-950 shadow-[0_10px_24px_-12px_rgba(34,211,238,0.8)] hover:-translate-y-px hover:bg-signal-600",
  secondary:
    "bg-signal-50 text-signal-700 ring-1 ring-inset ring-signal-200 hover:bg-signal-100",
  ghost: "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
  danger:
    "bg-red-500 text-white shadow-[0_6px_16px_-6px_rgba(239,68,68,0.6)] hover:bg-red-600",
  outline:
    "border border-slate-200 bg-white text-slate-900 shadow-sm hover:border-signal-300 hover:text-signal-700",
};

const sizes = {
  sm: "h-8 px-3 text-xs",
  md: "h-10 px-4 text-sm",
  icon: "h-9 w-9",
};

export function Button({ className, variant = "primary", size = "md", ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-xl font-semibold transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:pointer-events-none disabled:opacity-50",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}
