import { api } from "@/lib/api";
import type { Defect } from "@/types";

interface ApiDefect {
  id: string;
  title: string;
  description?: string;
  severity: Defect["severity"];
  priority: Defect["priority"];
  status: string;
  assignee_id?: string | null;
  reporter_id: string;
  project_id: string;
  test_case_id?: string | null;
  test_run_id?: string | null;
  reported_at?: string;
  steps_to_reproduce?: string;
  auto_assigned?: boolean;
  assigned_while_overloaded?: boolean;
}

export interface WorkloadEntry {
  user_id: string;
  full_name: string | null;
  score: number;
  open_tasks: number;
  open_defects: number;
  overdue_tasks: number;
  overloaded: boolean;
}

export interface LeaderboardEntry {
  user_id: string;
  full_name: string | null;
  points: number;
}

function toDefect(d: ApiDefect): Defect {
  return {
    id: d.id,
    title: d.title,
    description: d.description ?? "",
    severity: d.severity,
    priority: d.priority,
    status: d.status.replace("_", "-") as Defect["status"],
    assigneeId: d.assignee_id ?? "",
    reporterId: d.reporter_id,
    projectId: d.project_id,
    testCaseId: d.test_case_id ?? null,
    testRunId: d.test_run_id ?? null,
    reportedAt: (d.reported_at ?? "").slice(0, 10),
    stepsToReproduce: d.steps_to_reproduce ?? "",
    autoAssigned: d.auto_assigned ?? false,
    assignedWhileOverloaded: d.assigned_while_overloaded ?? false,
  };
}

export async function fetchDefects(): Promise<Defect[]> {
  const res = await api<{ data: ApiDefect[] }>("/api/defects");
  return res.data.map(toDefect);
}

export async function fetchWorkload(projectId: string): Promise<WorkloadEntry[]> {
  return (await api<{ data: WorkloadEntry[] }>(`/api/defects/workload?project_id=${projectId}`)).data;
}

export async function fetchLeaderboard(projectId: string): Promise<LeaderboardEntry[]> {
  return (await api<{ data: LeaderboardEntry[] }>(`/api/defects/leaderboard?project_id=${projectId}`)).data;
}

export const defectsApi = {
  // An empty assignee means "assign to the least busy developer".
  create: (d: Omit<Defect, "id" | "reportedAt">) =>
    api("/api/defects", {
      method: "POST",
      body: JSON.stringify({
        title: d.title,
        description: d.description,
        project_id: d.projectId,
        severity: d.severity,
        priority: d.priority,
        steps_to_reproduce: d.stepsToReproduce,
        assignee_id: d.assigneeId || undefined,
        test_case_id: d.testCaseId || undefined,
        test_run_id: d.testRunId || undefined,
      }),
    }),

  // Sends only what changed.
  update: async (defect: Defect, patch: Partial<Defect>) => {
    if (patch.projectId && patch.projectId !== defect.projectId) {
      throw new Error("A defect can't be moved to another project.");
    }

    const changed = <K extends keyof Defect>(key: K) =>
      patch[key] !== undefined && patch[key] !== defect[key] ? patch[key] : undefined;

    const body = JSON.stringify({
      title: changed("title"),
      description: changed("description"),
      severity: changed("severity"),
      priority: changed("priority"),
      status: (changed("status") as string | undefined)?.replace("-", "_"),
      steps_to_reproduce: changed("stepsToReproduce"),
      assignee_id: changed("assigneeId") || undefined,
      test_case_id: changed("testCaseId") || undefined,
    });

    if (body !== "{}") await api(`/api/defects/${defect.id}`, { method: "PATCH", body });
  },

  remove: (id: string) => api(`/api/defects/${id}`, { method: "DELETE" }),
};