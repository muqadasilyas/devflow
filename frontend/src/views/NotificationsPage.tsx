import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Trophy,Bell, CheckCheck, Trash2, UserPlus, FolderKanban, Timer, FlaskConical, Bug, ArrowRight, Mail,
} from "lucide-react";
import { useData } from "@/store/DataContext";
import { PageHeader, EmptyState } from "@/components/ui/primitives";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { formatDate } from "@/lib/utils";
import type { NotificationType } from "@/types";

const typeIcon: Record<NotificationType, React.ReactNode> = {
  "task-assigned": <UserPlus className="h-4 w-4" />,
  "project-update": <FolderKanban className="h-4 w-4" />,
  deadline: <Timer className="h-4 w-4" />,
  "test-result": <FlaskConical className="h-4 w-4" />,
  "defect-reported": <Bug className="h-4 w-4" />,
  "defect-status": <Bug className="h-4 w-4" />,
    reward: <Trophy className="h-4 w-4" />,
};

const typeTone: Record<NotificationType, "blue" | "green" | "amber" | "red" | "gray"> = {
  "task-assigned": "blue",
  "project-update": "blue",
  deadline: "amber",
  "test-result": "green",
  "defect-reported": "red",
  "defect-status": "amber",
    reward: "amber",
};

export default function NotificationsPage() {
  const { notifications, markNotificationRead, markAllNotificationsRead, deleteNotification } = useData();
  const [filter, setFilter] = useState<"all" | "unread">("all");

  const filtered = filter === "unread" ? notifications.filter((n) => !n.read) : notifications;
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Notifications"
        description={`${unreadCount} unread of ${notifications.length} total`}
        actions={
          <Button variant="outline" onClick={markAllNotificationsRead} disabled={unreadCount === 0}>
            <CheckCheck className="h-4 w-4" /> Mark all read
          </Button>
        }
      />

      <div className="flex items-center gap-2">
        <Button size="sm" variant={filter === "all" ? "primary" : "secondary"} onClick={() => setFilter("all")}>
          All
        </Button>
        <Button size="sm" variant={filter === "unread" ? "primary" : "secondary"} onClick={() => setFilter("unread")}>
          Unread {unreadCount > 0 && `(${unreadCount})`}
        </Button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-6 w-6" />}
          title={filter === "unread" ? "You're all caught up" : "No notifications"}
          message={filter === "unread" ? "No unread notifications right now." : "Activity from your workspace will show up here."}
        />
      ) : (
        <div className="space-y-2">
          {filtered.map((n) => (
            <div
              key={n.id}
              className={`group flex items-start gap-3 rounded-lg border p-4 shadow-sm transition ${
                n.read ? "border-slate-200 bg-white" : "border-blue-100 bg-blue-50/40"
              }`}
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                  n.read ? "bg-slate-100 text-slate-500" : "bg-blue-100 text-blue-600"
                }`}
              >
                {typeIcon[n.type]}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-medium text-slate-900">{n.title}</p>
                  <Badge tone={typeTone[n.type]}>{n.type.replace("-", " ")}</Badge>
                  {!n.read && <span className="h-1.5 w-1.5 rounded-full bg-blue-500" aria-label="Unread" />}
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{n.message}</p>
                <p className="mt-1 text-[11px] text-slate-400">{formatDate(n.createdAt)}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {n.link && (
                  <Link
                    to={n.link}
                    onClick={() => markNotificationRead(n.id)}
                    className="inline-flex items-center gap-1 rounded p-1.5 text-[11px] font-medium text-blue-600 hover:bg-blue-50"
                  >
                    View <ArrowRight className="h-3 w-3" />
                  </Link>
                )}
                {!n.read && (
                  <button
                    onClick={() => markNotificationRead(n.id)}
                    className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-blue-600"
                    aria-label="Mark as read"
                    title="Mark as read"
                  >
                    <Mail className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  onClick={() => deleteNotification(n.id)}
                  className="rounded p-1.5 text-slate-400 opacity-0 transition group-hover:opacity-100 hover:bg-slate-100 hover:text-red-600"
                  aria-label="Delete notification"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
