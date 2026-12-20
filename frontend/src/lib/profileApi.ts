import { api } from "@/lib/api";
import type { NotificationSettings } from "@/types";

// Missing settings count as "on", except the email digest.
export function toNotificationSettings(raw?: Record<string, boolean> | null): NotificationSettings {
  return {
    taskAssignments: raw?.task_assignments ?? true,
    projectUpdates: raw?.project_updates ?? true,
    deadlines: raw?.deadlines ?? true,
    testResults: raw?.test_results ?? true,
    defectUpdates: raw?.defect_updates ?? true,
    emailDigest: raw?.email_digest ?? false,
  };
}

export const profileApi = {
  save: (fullName: string, title: string) =>
    api("/api/users/me", {
      method: "PUT",
      body: JSON.stringify({ full_name: fullName.trim(), title: title.trim() }),
    }),

  saveNotifications: (p: NotificationSettings) =>
    api("/api/users/me", {
      method: "PUT",
      body: JSON.stringify({
        notification_preferences: {
          task_assignments: p.taskAssignments,
          project_updates: p.projectUpdates,
          deadlines: p.deadlines,
          test_results: p.testResults,
          defect_updates: p.defectUpdates,
          email_digest: p.emailDigest,
        },
      }),
    }),
};