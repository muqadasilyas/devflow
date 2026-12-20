import { api } from "@/lib/api";

export interface ActivityEntry {
  id: string;
  actorName: string;
  kind: "task" | "test" | "defect" | "project" | "team";
  detail: string;
  context: string;
  createdAt: string;
}

interface ApiActivity {
  id: string;
  actor_name?: string | null;
  kind: ActivityEntry["kind"];
  detail: string;
  context?: string;
  created_at: string;
}

export async function fetchActivities(projectId: string, limit = 15): Promise<ActivityEntry[]> {
  const res = await api<{ data: ApiActivity[] }>(`/api/activities?project_id=${projectId}&limit=${limit}`);

  return res.data.map((a) => ({
    id: a.id,
    actorName: a.actor_name || "Someone",
    kind: a.kind,
    detail: a.detail,
    context: a.context ?? "",
    createdAt: a.created_at,
  }));
}