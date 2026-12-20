import { api } from "@/lib/api";
import type { Notification, NotificationType } from "@/types";

interface ApiNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  link?: string | null;
  read?: boolean;
  created_at?: string;
}

const KNOWN: NotificationType[] = [
  "task-assigned", "project-update", "deadline", "test-result",
  "defect-reported", "defect-status", "reward",
];

function toNotification(n: ApiNotification): Notification {
  const type = n.type.replace(/_/g, "-") as NotificationType;

  return {
    id: n.id,
    type: KNOWN.includes(type) ? type : "project-update",
    title: n.title,
    message: n.message,
    createdAt: n.created_at ?? new Date().toISOString(),
    read: n.read ?? false,
    link: n.link ?? undefined,
  };
}

export async function fetchNotifications(): Promise<Notification[]> {
  const res = await api<{ data: ApiNotification[] }>("/api/notifications");
  return res.data.map(toNotification);
}

export const notificationsApi = {
  markRead: (id: string) => api(`/api/notifications/${id}/read`, { method: "PATCH" }),
  markAllRead: () => api("/api/notifications/read-all", { method: "PATCH" }),
  remove: (id: string) => api(`/api/notifications/${id}`, { method: "DELETE" }),
};