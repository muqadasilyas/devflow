import { api } from "@/lib/api";
import type { Project, Role, User } from "@/types";

interface ApiProject {
  id: string;
  key?: string;
  name: string;
  description: string;
  manager_id: string;
  member_ids: string[];
  start_date?: string | null;
  due_date?: string | null;
  status?: string;
  priority?: Project["priority"];
  budget?: number;
  milestones?: { id: string; title: string; due_date: string | null; done: boolean }[];
}

interface ApiMember {
  uid: string;
  full_name: string | null;
  email: string | null;
  role: string | null;
  title?: string | null;
  avatar_color?: string | null;
  activity_status?: User["activityStatus"] | null;
}

type Data<T> = { data: T };

function toProject(p: ApiProject): Project {
  return {
    id: p.id,
    key: p.key || p.name.slice(0, 3).toUpperCase(),
    name: p.name,
    description: p.description,
    ownerId: p.manager_id,
    memberIds: p.member_ids ?? [],
    startDate: p.start_date ?? "",
    deadline: p.due_date ?? "",
    status: (p.status ?? "planning").replace("_", "-") as Project["status"],
    priority: p.priority ?? "medium",
    budget: p.budget ?? 0,
    milestones: (p.milestones ?? []).map((m) => ({
      id: m.id,
      title: m.title,
      dueDate: m.due_date ?? "",
      done: m.done,
    })),
  };
}

// Only the fields present in `p` are sent.
function toBody(p: Partial<Project>) {
  return JSON.stringify({
    key: p.key,
    name: p.name,
    description: p.description,
    manager_id: p.ownerId || undefined,
    member_ids: p.memberIds,
    start_date: p.startDate || undefined,
    due_date: p.deadline || undefined,
    status: p.status?.replace("-", "_"),
    priority: p.priority,
    budget: p.budget,
    milestones: p.milestones?.map((m) => ({
      id: m.id,
      title: m.title,
      due_date: m.dueDate || null,
      done: m.done,
    })),
  });
}

function toUser(m: ApiMember): User {
  return {
    id: m.uid,
    name: m.full_name || m.email || "Unknown",
    email: m.email ?? "",
    role: (m.role ?? "developer").replace("_", "-") as Role,
    title: m.title ?? "",
    avatarColor: m.avatar_color || "#ff3d9a",
    activityStatus: m.activity_status ?? "offline",
    projectIds: [],
    joinedDate: "",
  };
}

interface ApiTeamMember extends Omit<ApiMember, "uid"> {
  id: string;
  project_ids: string[];
}

export async function fetchWorkspace(myId: string) {
  const [list, team, me] = await Promise.all([
    api<Data<ApiProject[]>>("/api/projects"),
    api<Data<ApiTeamMember[]>>("/api/team/members"),
    api<ApiMember>("/api/users/me"),
  ]);

  const users = team.data.map((m) => ({ ...toUser({ ...m, uid: m.id }), projectIds: m.project_ids }));

  // Someone with no projects yet is not in the team list.
  if (!users.some((u) => u.id === myId)) users.unshift(toUser(me));

  return { projects: list.data.map(toProject), users };
}

export const projectsApi = {
  create: (p: Partial<Project>) =>
    api("/api/projects", { method: "POST", body: toBody({ ...p, ownerId: undefined }) }),
  update: (id: string, patch: Partial<Project>) =>
    api(`/api/projects/${id}`, { method: "PATCH", body: toBody(patch) }),
  remove: (id: string) => api(`/api/projects/${id}`, { method: "DELETE" }),
  addMember: (id: string, email: string) =>
    api(`/api/projects/${id}/members`, { method: "POST", body: JSON.stringify({ email }) }),
};