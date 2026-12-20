export const statusColorMap: Record<string, string> = {
  todo: "#6f7598",
  "in-progress": "#ff3d9a",
  "in-review": "#22d3ee",
  done: "#2fdc98",
  passed: "#2fdc98",
  failed: "#ff5a5f",
  blocked: "#ff3d9a",
  "not-run": "#3a3f66",
  open: "#ff5a5f",
  resolved: "#2fdc98",
  closed: "#8a90b4",
  critical: "#ff5a5f",
  high: "#ffc43d",
  medium: "#22d3ee",
  low: "#6f7598",
  functional: "#22d3ee",
  integration: "#22d3ee",
  regression: "#ff3d9a",
  ui: "#2fdc98",
  performance: "#ff5a5f",
  security: "#8a90b4",
};

export const TASK_STATUSES = ["todo", "in-progress", "in-review", "done"] as const;
export const TEST_STATUSES = ["passed", "failed", "blocked", "not-run"] as const;
export const PRIORITIES = ["low", "medium", "high", "critical"] as const;
export const SEVERITIES = ["critical", "high", "medium", "low"] as const;
export const DEFECT_STATUSES = ["open", "in-progress", "resolved", "closed"] as const;
export const TEST_TYPES = ["functional", "integration", "regression", "ui", "performance", "security"] as const;
export const ROLES = ["admin", "project-manager", "developer", "qa-engineer", "viewer"] as const;
