import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bell, Check, ChevronDown, Search, LogOut, CircleUser as UserCircle, Settings as SettingsIcon, Building2, Trash2, CheckCheck, RotateCcw } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useData } from "@/store/DataContext";
import { Avatar } from "@/components/ui/Avatar";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { cn, relativeDays } from "@/lib/utils";

export function Topbar({ onNavigate }: { onNavigate?: () => void }) {
  const { notifications, users, projects, tasks, defects, testCases, currentUserId, settings, markNotificationRead, markAllNotificationsRead, deleteNotification, resetDemoData } = useData();
  const { profile, signOut } = useAuth();
  const [openPanel, setOpenPanel] = useState<"none" | "bell" | "user" | "workspace">("none");
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const me = users.find((u) => u.id === currentUserId);
  const unread = notifications.filter((n) => !n.read);
  const togglePanel = (p: typeof openPanel) => setOpenPanel((cur) => (cur === p ? "none" : p));

  const ql = query.trim().toLowerCase();
  const results: { label: string; sub: string; to: string }[] = [];
  if (ql) {
    projects.filter((p) => p.name.toLowerCase().includes(ql)).forEach((p) => results.push({ label: p.name, sub: "Project", to: `/projects/${p.id}` }));
    tasks.filter((t) => t.title.toLowerCase().includes(ql)).slice(0, 4).forEach((t) => results.push({ label: t.title, sub: "Task", to: "/tasks" }));
    defects.filter((d) => d.title.toLowerCase().includes(ql)).slice(0, 4).forEach((d) => results.push({ label: d.title, sub: "Defect", to: "/defects" }));
    testCases.filter((tc) => tc.title.toLowerCase().includes(ql)).slice(0, 4).forEach((tc) => results.push({ label: tc.title, sub: "Test case", to: "/test-cases" }));
    results.splice(8);
  }

  return (
    <div className="ml-auto flex items-center gap-2 lg:ml-0">
      <div className="relative hidden w-56 sm:block xl:w-64">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search projects, tasks, defects..."
          aria-label="Search"
          className="h-10 w-full rounded-full border border-slate-200 bg-white/90 pl-10 pr-4 text-sm text-slate-900 shadow-sm backdrop-blur placeholder:text-slate-400 focus:border-signal-500 focus:outline-none focus:ring-4 focus:ring-signal-500/15"
        />
        {results.length > 0 && (
          <div className="absolute left-0 right-0 top-12 overflow-hidden rounded-2xl border border-slate-200 bg-[rgb(var(--surface))] p-1 shadow-2xl shadow-ink-900/15">
            {results.map((r, i) => (
              <button
                key={i}
                onClick={() => { navigate(r.to); setQuery(""); onNavigate?.(); }}
                className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left hover:bg-signal-50"
              >
                <span className="truncate text-sm text-slate-800">{r.label}</span>
                <span className="text-[10px] font-medium uppercase tracking-wide text-slate-400">{r.sub}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Workspace selector */}
      <div className="relative hidden 2xl:block">
        <button
          onClick={() => togglePanel("workspace")}
          className="flex h-10 items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-900 shadow-sm transition-colors hover:border-signal-300"
        >
          <Building2 className="h-3.5 w-3.5 text-slate-400" />
          <span className="max-w-[120px] truncate">{settings.workspace.name}</span>
          <ChevronDown className="h-3 w-3 text-slate-400" />
        </button>
        {openPanel === "workspace" && (
          <>
            <div className="fixed inset-0 z-30" onClick={() => setOpenPanel("none")} />
            <div className="absolute right-0 top-10 z-40 w-64 rounded-2xl border border-slate-200 bg-[rgb(var(--surface))] p-4 shadow-2xl shadow-ink-900/15">
              <p className="text-xs font-semibold text-slate-900">{settings.workspace.name}</p>
              <p className="mt-0.5 text-[11px] text-slate-500">{settings.workspace.domain}</p>
              <p className="mt-2 text-[11px] leading-relaxed text-slate-500">{settings.workspace.description}</p>
              <Link
                to="/settings"
                onClick={() => setOpenPanel("none")}
                className="mt-3 flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-700"
              >
                <SettingsIcon className="h-3 w-3" /> Workspace settings
              </Link>
            </div>
          </>
        )}
      </div>

      <ThemeToggle />

      {/* Notifications */}
      <div className="relative">
        <button
          onClick={() => togglePanel("bell")}
          className="relative flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition-colors hover:border-signal-300 hover:text-signal-600"
          aria-label="Notifications"
        >
          <Bell className="h-4.5 w-4.5" />
          {unread.length > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-coral-500 ring-2 ring-midnight px-0.5 text-[9px] font-semibold text-white">
              {unread.length}
            </span>
          )}
        </button>
        {openPanel === "bell" && (
          <>
            <div className="fixed inset-0 z-30" onClick={() => setOpenPanel("none")} />
            <div className="absolute right-0 top-11 z-40 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-[rgb(var(--surface))] shadow-2xl shadow-ink-900/15">
              <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2">
                <p className="text-xs font-semibold text-slate-900">Notifications</p>
                <button
                  onClick={markAllNotificationsRead}
                  className="flex items-center gap-1 text-[11px] font-medium text-blue-600 hover:text-blue-700"
                  disabled={unread.length === 0}
                >
                  <CheckCheck className="h-3 w-3" /> Mark all read
                </button>
              </div>
              <div className="max-h-80 overflow-y-auto">
                {notifications.slice(0, 6).map((n) => (
                  <div
                    key={n.id}
                    className={cn("flex gap-2 border-b border-slate-50 px-3 py-2.5", !n.read && "bg-blue-50/40")}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-slate-900">{n.title}</p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500">{n.message}</p>
                      <p className="mt-1 text-[10px] text-slate-400">{relativeDays(n.createdAt) === 0 ? "Today" : `${Math.abs(relativeDays(n.createdAt))}d ago`}</p>
                    </div>
                    <div className="flex flex-col gap-1">
                      {!n.read && (
                        <button onClick={() => markNotificationRead(n.id)} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-emerald-600" aria-label="Mark as read">
                          <Check className="h-3 w-3" />
                        </button>
                      )}
                      <button onClick={() => deleteNotification(n.id)} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-red-600" aria-label="Delete notification">
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}
                {notifications.length === 0 && (
                  <p className="px-3 py-6 text-center text-xs text-slate-400">No notifications</p>
                )}
              </div>
              <Link to="/notifications" onClick={() => setOpenPanel("none")} className="block border-t border-slate-100 px-3 py-2 text-center text-xs font-medium text-blue-600 hover:bg-slate-50">
                View all notifications
              </Link>
            </div>
          </>
        )}
      </div>

      {/* User menu */}
      <div className="relative">
        <button
          onClick={() => togglePanel("user")}
          className="flex h-10 items-center gap-2 rounded-full border border-slate-200 bg-white p-1 pr-3 shadow-sm transition-colors hover:border-signal-300"
        >
                  <Avatar name={profile?.full_name ?? me?.name ?? "User"} color={me?.avatarColor ?? "#22d3ee"} size="sm" />
          <span className="hidden text-xs font-medium text-slate-700 lg:block">{me?.name}</span>
          <ChevronDown className="hidden h-3 w-3 text-slate-400 lg:block" />
        </button>
        {openPanel === "user" && (
          <>
            <div className="fixed inset-0 z-30" onClick={() => setOpenPanel("none")} />
            <div className="absolute right-0 top-10 z-40 w-56 rounded-2xl border border-slate-200 bg-[rgb(var(--surface))] py-1 shadow-2xl shadow-ink-900/15">
              <div className="border-b border-slate-100 px-3 py-2">
                <p className="text-xs font-semibold text-slate-900">{me?.name}</p>
                <p className="text-[11px] text-slate-500">{me?.email}</p>
              </div>
              <Link to="/settings" onClick={() => setOpenPanel("none")} className="flex items-center gap-2 px-3 py-2 text-xs text-slate-700 hover:bg-slate-50">
                <UserCircle className="h-3.5 w-3.5 text-slate-400" /> My profile
              </Link>
              <Link to="/settings" onClick={() => setOpenPanel("none")} className="flex items-center gap-2 px-3 py-2 text-xs text-slate-700 hover:bg-slate-50">
                <SettingsIcon className="h-3.5 w-3.5 text-slate-400" /> Settings
              </Link>
              <div className="border-t border-slate-100 pt-1">
                <button
                  onClick={() => signOut()}
                  className="flex w-full items-center gap-2 px-3 py-2 text-xs text-slate-700 hover:bg-slate-50"
                >
                  <LogOut className="h-3.5 w-3.5 text-slate-400" /> Sign out
                </button>
                <button
                  onClick={() => { if (confirm("Reset all demo data back to the original sample content?")) resetDemoData(); }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-xs text-slate-700 hover:bg-slate-50"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-slate-400" /> Reset demo data
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

