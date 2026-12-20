import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import type { Priority, ProjectStatus, Severity, TaskStatus, TestStatus, DefectStatus, Role, TestType } from "@/types";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset whitespace-nowrap",
  {
    variants: {
      tone: {
        gray: "bg-slate-50 text-slate-600 ring-slate-200",
        blue: "bg-signal-50 text-signal-700 ring-signal-200",
        green: "bg-emerald-50 text-emerald-700 ring-emerald-200",
        amber: "bg-coral-50 text-coral-700 ring-coral-200",
        red: "bg-red-50 text-red-700 ring-red-200",
        violet: "bg-ink-900 text-white ring-ink-900",
        outline: "bg-white text-slate-600 ring-slate-200",
      },
    },
    defaultVariants: { tone: "gray" },
  },
);

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, tone, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}

export const projectStatusTone: Record<ProjectStatus, NonNullable<BadgeProps["tone"]>> = {
  planning: "violet",
  active: "green",
  "on-hold": "amber",
  completed: "blue",
};

export const priorityTone: Record<Priority, NonNullable<BadgeProps["tone"]>> = {
  critical: "red",
  high: "amber",
  medium: "blue",
  low: "gray",
};

export const severityTone = priorityTone as Record<Severity, NonNullable<BadgeProps["tone"]>>;

export const taskStatusTone: Record<TaskStatus, NonNullable<BadgeProps["tone"]>> = {
  todo: "gray",
  "in-progress": "amber",
  "in-review": "violet",
  done: "green",
};

export const testStatusTone: Record<TestStatus, NonNullable<BadgeProps["tone"]>> = {
  "not-run": "gray",
  passed: "green",
  failed: "red",
  blocked: "amber",
};

export const defectStatusTone: Record<DefectStatus, NonNullable<BadgeProps["tone"]>> = {
  open: "red",
  "in-progress": "amber",
  resolved: "green",
  closed: "gray",
};

export const roleTone: Record<Role, NonNullable<BadgeProps["tone"]>> = {
  admin: "violet",
  "project-manager": "blue",
  developer: "green",
  "qa-engineer": "amber",
  viewer: "gray",
};

export const testTypeTone: Record<TestType, NonNullable<BadgeProps["tone"]>> = {
  functional: "blue",
  integration: "violet",
  regression: "amber",
  ui: "green",
  performance: "red",
  security: "gray",
};

export function labelize(value: string): string {
  return value
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}
