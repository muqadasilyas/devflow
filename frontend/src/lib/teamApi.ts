import { api } from "@/lib/api";
import type { User } from "@/types";

export const teamApi = {
  // Managers can change a member's title, role and the projects they manage.
  update: (id: string, patch: Partial<User>) =>
    api(`/api/team/members/${id}`, {
      method: "PATCH",
      body: JSON.stringify({
        title: patch.title,
        role: patch.role?.replace("-", "_"),
        project_ids: patch.projectIds,
      }),
    }),

  // Removes the person from the projects you manage. Their account stays.
  remove: (id: string) => api(`/api/team/members/${id}`, { method: "DELETE" }),
};