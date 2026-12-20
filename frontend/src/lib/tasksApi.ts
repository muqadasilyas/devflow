import { api } from "@/lib/api";
import type { Task, TaskStatus } from "@/types";

interface ApiTask {
  id: string;
  title: string;
  description: string;
  project_id: string;
  assignee_id: string;
  priority: Task["priority"];
  status: string;
  due_date?: string | null;
  labels?: string[];
  created_at?: string;
}

const toApiStatus = (s: TaskStatus) => (s === "todo" ? "to_do" : s.replace("-", "_"));

// The board has no backlog column, so backlog tasks show under To do.
const fromApiStatus = (s: string) =>
  (s === "to_do" || s === "backlog" ? "todo" : s.replace("_", "-")) as TaskStatus;

function toTask(t: ApiTask): Task {
  return {
    id: t.id,
    title: t.title,
    description: t.description,
    projectId: t.project_id,
    assigneeId: t.assignee_id,
    priority: t.priority,
    status: fromApiStatus(t.status),
    dueDate: t.due_date ?? "",
    labels: t.labels ?? [],
    createdAt: (t.created_at ?? "").slice(0, 10),
  };
}

export async function fetchTasks(): Promise<Task[]> {
  const res = await api<{ data: ApiTask[] }>("/api/tasks");
  return res.data.map(toTask);
}

export const tasksApi = {
  create: (t: Omit<Task, "id" | "createdAt">) =>
    api("/api/tasks", {
      method: "POST",
      body: JSON.stringify({
        title: t.title,
        description: t.description,
        project_id: t.projectId,
        assignee_id: t.assigneeId,
        priority: t.priority,
        status: toApiStatus(t.status),
        due_date: t.dueDate || null,
        labels: t.labels,
      }),
    }),

  // Sends only what changed. Status has its own endpoint, so an assigned
  // developer can move a task without permission to edit its details.
  update: async (task: Task, patch: Partial<Task>) => {
    if (patch.projectId && patch.projectId !== task.projectId) {
      throw new Error("A task can't be moved to another project.");
    }

    const changed = <K extends keyof Task>(key: K) =>
      patch[key] !== undefined && JSON.stringify(patch[key]) !== JSON.stringify(task[key])
        ? patch[key]
        : undefined;

    const details = JSON.stringify({
      title: changed("title"),
      description: changed("description"),
      assignee_id: changed("assigneeId"),
      priority: changed("priority"),
      due_date: changed("dueDate") || undefined,
      labels: changed("labels"),
    });

    if (details !== "{}") {
      await api(`/api/tasks/${task.id}`, { method: "PATCH", body: details });
    }

    if (patch.status && patch.status !== task.status) {
      await api(`/api/tasks/${task.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: toApiStatus(patch.status) }),
      });
    }
  },

  remove: (id: string) => api(`/api/tasks/${id}`, { method: "DELETE" }),
};