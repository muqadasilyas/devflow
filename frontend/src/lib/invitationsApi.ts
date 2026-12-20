import { api } from "@/lib/api";
import type { Invitation } from "@/types";

interface ApiInvitation {
  id: string;
  email: string;
  project_id: string;
  project_name?: string | null;
  invited_by: string;
  invited_by_name?: string | null;
  status: string;
  expires_at?: string | null;
}

function toInvitation(i: ApiInvitation): Invitation {
  const expired = !!i.expires_at && new Date(i.expires_at).getTime() < Date.now();

  return {
    id: i.id,
    email: i.email,
    projectId: i.project_id,
    projectName: i.project_name ?? "a project",
    invitedBy: i.invited_by,
    invitedByName: i.invited_by_name ?? "A project manager",
    status: i.status === "pending" && expired ? "expired" : (i.status as Invitation["status"]),
    expiresAt: i.expires_at ?? "",
  };
}

export async function fetchInvitations(): Promise<Invitation[]> {
  const res = await api<{ data: ApiInvitation[] }>("/api/invitations");
  return res.data.map(toInvitation);
}

export const invitationsApi = {
  send: (email: string, projectId: string) =>
    api("/api/invitations", {
      method: "POST",
      body: JSON.stringify({ email: email.trim().toLowerCase(), project_id: projectId, role: "member" }),
    }),
  accept: (id: string) => api(`/api/invitations/${id}/accept`, { method: "POST" }),
  reject: (id: string) => api(`/api/invitations/${id}/reject`, { method: "POST" }),
};