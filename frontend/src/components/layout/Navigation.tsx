import { Link, NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  FolderKanban,
  SquareCheck as CheckSquare,
  Users,
  ShieldCheck,
  FlaskConical,
  CirclePlay as PlayCircle,
  Bug,
  ChartBar as BarChart3,
  Bell,
  Settings,
  Zap,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useData } from "@/store/DataContext";

type NavItem = { to: string; label: string; icon: typeof Zap; end?: boolean };
type NavGroup = { id: string; label: string; items: NavItem[] };

export const navGroups: NavGroup[] = [
  {
    id: "build",
    label: "Build",
    items: [
      { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
      { to: "/projects", label: "Projects", icon: FolderKanban },
      { to: "/tasks", label: "My Tasks", icon: CheckSquare },
      { to: "/team", label: "Team", icon: Users },
    ],
  },
  {
    id: "verify",
    label: "Verify",
    items: [
      { to: "/QA", label: "QA Overview", icon: ShieldCheck, end: true },
      { to: "/test-cases", label: "Test Cases", icon: FlaskConical },
      { to: "/test-runs", label: "Test Runs", icon: PlayCircle },
      { to: "/defects", label: "Defects", icon: Bug },
    ],
  },
  {
    id: "learn",
    label: "Learn",
    items: [
      { to: "/reports", label: "Reports", icon: BarChart3 },
      { to: "/notifications", label: "Inbox", icon: Bell },
      { to: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

function matches(item: NavItem, pathname: string) {
  if (item.end) return pathname === item.to;
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
}

export function activeGroupFor(pathname: string): NavGroup {
  return navGroups.find((g) => g.items.some((i) => matches(i, pathname))) ?? navGroups[0];
}

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label="Devflow home">
      <span className="relative flex h-9 w-9 items-center justify-center rounded-full border border-signal-200 bg-signal-50 text-signal-400 shadow-[0_0_28px_-6px_rgba(34,211,238,0.9)]">
        <Zap className="h-4 w-4" strokeWidth={2.5} />
        <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-pink-500 shadow-[0_0_10px_rgba(255,61,154,0.9)]" aria-hidden />
      </span>
      <span className="text-lg font-semibold tracking-tight text-slate-900">
        Dev<span className="text-glow">flow</span>
      </span>
    </Link>
  );
}

/** Primary tier: three mode switches. Clicking one jumps to its first screen. */
export function ModeSwitch() {
  const { pathname } = useLocation();
  const active = activeGroupFor(pathname);

  return (
    <nav aria-label="Modes" className="hidden items-center gap-1 rounded-full border border-slate-200 bg-slate-50 p-1 lg:flex">
      {navGroups.map((g) => {
        const isActive = g.id === active.id;
        return (
          <Link
            key={g.id}
            to={g.items[0].to}
            aria-current={isActive ? "true" : undefined}
            className={cn(
              "rounded-full px-4 py-1.5 text-sm font-medium transition-all duration-300",
              isActive
                ? "bg-signal-500 text-ink-950 shadow-[0_0_24px_-4px_rgba(34,211,238,0.8)]"
                : "text-slate-500 hover:text-slate-900",
            )}
          >
            {g.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Secondary tier: the screens inside the active mode, as an underline tab strip. */
export function SubNav() {
  const { pathname } = useLocation();
  const { notifications } = useData();
  const unread = notifications.filter((n) => !n.read).length;
  const group = activeGroupFor(pathname);

  return (
    <nav aria-label={`${group.label} screens`} className="hidden lg:block">
      <ul className="flex items-center gap-1">
        {group.items.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  "group relative flex items-center gap-2 px-3 pb-3 pt-2 text-sm font-medium transition-colors",
                  isActive ? "text-slate-950" : "text-slate-500 hover:text-slate-900",
                )
              }
            >
              {({ isActive }) => (
                <>
                  <item.icon className={cn("h-4 w-4", isActive ? "text-signal-400" : "group-hover:text-signal-400")} />
                  {item.label}
                  {item.to === "/notifications" && unread > 0 && (
                    <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-pink-500 px-1 text-[10px] font-bold text-ink-950">
                      {unread}
                    </span>
                  )}
                  <span
                    aria-hidden
                    className={cn(
                      "absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-gradient-to-r from-signal-500 to-pink-500 transition-opacity",
                      isActive ? "opacity-100 shadow-[0_0_12px_rgba(34,211,238,0.8)]" : "opacity-0",
                    )}
                  />
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Small-screen menu: a frosted sheet that drops from the top bar. */
export function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { notifications } = useData();
  const unread = notifications.filter((n) => !n.read).length;
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
      <div className="absolute inset-0 bg-ink-950/70 backdrop-blur-sm" onClick={onClose} />
      <div className="glass absolute inset-x-3 top-3 max-h-[calc(100vh-1.5rem)] overflow-y-auto rounded-3xl p-4">
        <div className="flex items-center justify-between">
          <Logo />
          <button onClick={onClose} className="rounded-full p-2 text-slate-600 hover:bg-slate-100" aria-label="Close menu">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-4 flex flex-col gap-5">
          {navGroups.map((g) => (
            <div key={g.id}>
              <p className="px-1 pb-2 font-mono text-[11px] text-slate-400">{g.label.toLowerCase()}</p>
              <div className="grid grid-cols-2 gap-2">
                {g.items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={onClose}
                    className={({ isActive }) =>
                      cn(
                        "flex items-center gap-2 rounded-2xl border px-3 py-3 text-sm font-medium transition-colors",
                        isActive
                          ? "border-signal-200 bg-signal-50 text-slate-950"
                          : "border-slate-100 bg-slate-50 text-slate-600 hover:text-slate-900",
                      )
                    }
                  >
                    <item.icon className="h-4 w-4 text-signal-400" />
                    <span className="truncate">{item.label}</span>
                    {item.to === "/notifications" && unread > 0 && (
                      <span className="ml-auto rounded-full bg-pink-500 px-1.5 text-[10px] font-bold text-ink-950">{unread}</span>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
