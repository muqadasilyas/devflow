import { Link } from "react-router-dom";
import {
  FolderKanban, SquareCheck as CheckSquare, Bug, ShieldCheck, ArrowRight,
  TriangleAlert as AlertTriangle, CalendarClock, FlaskConical, Activity,
  CirclePlay as PlayCircle, Users, ListChecks, ClipboardList, CircleCheck as CheckCircle2,
  Timer,
} from "lucide-react";
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { useData } from "@/store/DataContext";
import { useAuth } from "@/hooks/useAuth";
import type { AppRole } from "@/hooks/useAuth";import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { Badge, projectStatusTone, priorityTone, labelize, testStatusTone } from "@/components/ui/Badge";
import { Avatar, AvatarStack } from "@/components/ui/Avatar";
import { ProgressBar } from "@/components/ui/primitives";
import { formatDate, dueLabel, percent } from "@/lib/utils";
import { TASK_STATUSES, statusColorMap } from "@/components/ui/statMeta";
import type { TaskStatus, User, TestCase } from "@/types";

const STATUS_COLORS: Record<TaskStatus, string> = {
  todo: "#6f7598",
  "in-progress": "#ff3d9a",
  "in-review": "#22d3ee",
  done: "#2fdc98",
};

const ROLE_COPY: Record<AppRole, { eyebrow: string; blurb: (n: { tasks: number; defects: number; projects: number }) => string }> = {
  qa_engineer: {
    eyebrow: "QA Workspace",
    blurb: (n) => `You have ${n.tasks} open test task${n.tasks === 1 ? "" : "s"} and ${n.defects} defect${n.defects === 1 ? "" : "s"} waiting on verification across ${n.projects} project${n.projects === 1 ? "" : "s"}.`,
  },
  developer: {
    eyebrow: "Dev Workspace",
    blurb: (n) => `You have ${n.tasks} open task${n.tasks === 1 ? "" : "s"} assigned to you across ${n.projects} project${n.projects === 1 ? "" : "s"}.`,
  },
  project_manager: {
    eyebrow: "Delivery Workspace",
    blurb: (n) => `You are tracking ${n.projects} project${n.projects === 1 ? "" : "s"} with ${n.tasks} open task${n.tasks === 1 ? "" : "s"} and ${n.defects} active defect${n.defects === 1 ? "" : "s"}.`,
  },
};

function PassRateDial({ rate, executed, total }: { rate: number | null; executed: number; total: number }) {
  const radius = 62;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - (rate ?? 0) / 100);
  return (
    <div className="glass flex items-center gap-5 rounded-2xl p-5 lg:flex-col lg:gap-3 lg:p-6">
      <div className="relative h-36 w-36 shrink-0">
        <svg viewBox="0 0 150 150" className="h-full w-full -rotate-90 drop-shadow-[0_0_12px_rgba(34,211,238,0.45)]" aria-hidden>
          <defs>
            <linearGradient id="dial-glow" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#22d3ee" />
              <stop offset="100%" stopColor="#ff3d9a" />
            </linearGradient>
          </defs>
          <circle cx="75" cy="75" r={radius} fill="none" stroke="rgba(128,134,170,0.18)" strokeWidth="12" />
          <circle
            cx="75"
            cy="75"
            r={radius}
            fill="none"
            stroke="url(#dial-glow)"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-[stroke-dashoffset] duration-1000 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-extrabold tracking-tight text-slate-950">{rate === null ? "—" : `${rate}%`}</span>
          <span className="font-mono text-[11px] text-signal-400">pass rate</span>
        </div>
      </div>
      <p className="max-w-[11rem] font-mono text-[11px] leading-relaxed text-slate-400 lg:text-center">
        {executed} of {total} test case{total === 1 ? "" : "s"} executed
      </p>
    </div>
  );
}

export default function DashboardPage() {
  const { projects, tasks, defects, testCases, users, settings, currentUserId } = useData();
  const { role } = useAuth();
  const me = users.find((u) => u.id === currentUserId);
  const appRole: AppRole = (role ?? "developer") as AppRole;

  const activeProjects = projects.filter((p) => p.status === "active").length;
  const completedTasks = tasks.filter((t) => t.status === "done").length;
  const openDefects = defects.filter((d) => d.status === "open" || d.status === "in-progress").length;

  const executed = testCases.filter((tc) => tc.status !== "not-run");
  const passed = testCases.filter((tc) => tc.status === "passed").length;
  const passRate = percent(passed, executed.length);

  const projectProgress = projects.map((p) => {
    const pt = tasks.filter((t) => t.projectId === p.id);
    const done = pt.filter((t) => t.status === "done").length;
    return { name: p.key, progress: percent(done, pt.length), tasks: pt.length };
  });

  const taskDist = TASK_STATUSES.map((s) => ({
    name: labelize(s),
    value: tasks.filter((t) => t.status === s).length,
    key: s,
  })).filter((d) => d.value > 0);

  const recentProjects = [...projects].sort((a, b) => b.startDate.localeCompare(a.startDate)).slice(0, 4);

  const upcomingDeadlines = [...tasks]
    .filter((t) => t.status !== "done")
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 5);

  const recentTests = [...testCases]
    .filter((tc) => tc.lastExecutedAt)
    .sort((a, b) => (b.lastExecutedAt ?? "").localeCompare(a.lastExecutedAt ?? ""))
    .slice(0, 5);

  const workload = users
    .filter((u) => u.role !== "viewer")
    .map((u) => {
      const open = tasks.filter((t) => t.assigneeId === u.id && t.status !== "done").length;
      return { user: u, open };
    })
    .sort((a, b) => b.open - a.open)
    .slice(0, 6);

  const myTasks = tasks.filter((t) => t.assigneeId === currentUserId && t.status !== "done").length;
  const overdueMine = tasks.filter(
    (t) => t.assigneeId === currentUserId && t.status !== "done" && t.dueDate < new Date().toISOString().slice(0, 10),
  ).length;
  const myCompleted = tasks.filter((t) => t.assigneeId === currentUserId && t.status === "done").length;
  const inReviewMine = tasks.filter((t) => t.assigneeId === currentUserId && t.status === "in-review").length;
  const myTests = testCases.filter((tc) => tc.assigneeId === currentUserId);
  const myTestsNotRun = myTests.filter((tc) => tc.status === "not-run").length;
  const myFailed = myTests.filter((tc) => tc.status === "failed").length;
  const myBlocked = myTests.filter((tc) => tc.status === "blocked").length;
  const myDefects = defects.filter((d) => d.assigneeId === currentUserId);
  const myOpenDefects = myDefects.filter((d) => d.status === "open" || d.status === "in-progress").length;
  const defectsToVerify = defects.filter((d) => d.status === "resolved").length;
  const managedProjects = projects.filter((p) => p.ownerId === currentUserId);
  const teamOverdue = tasks.filter(
    (t) => t.status !== "done" && t.dueDate < new Date().toISOString().slice(0, 10),
  ).length;

  const copy = ROLE_COPY[appRole];

  const quickActions: { to: string; label: string; icon: React.ReactNode }[] = {
    qa_engineer: [
      { to: "/test-cases", label: "Execute tests", icon: <PlayCircle className="h-4 w-4" /> },
      { to: "/test-runs", label: "New test run", icon: <ClipboardList className="h-4 w-4" /> },
      { to: "/defects", label: "Report defect", icon: <Bug className="h-4 w-4" /> },
    ],
    developer: [
      { to: "/tasks", label: "My tasks", icon: <CheckSquare className="h-4 w-4" /> },
      { to: "/defects", label: "My defects", icon: <Bug className="h-4 w-4" /> },
      { to: "/projects", label: "Projects", icon: <FolderKanban className="h-4 w-4" /> },
    ],
    project_manager: [
      { to: "/projects", label: "New project", icon: <FolderKanban className="h-4 w-4" /> },
      { to: "/team", label: "Manage team", icon: <Users className="h-4 w-4" /> },
      { to: "/reports", label: "View reports", icon: <Activity className="h-4 w-4" /> },
    ],
  }[appRole];

  return (
    <div className="stagger flex flex-col gap-6">
      {/* Hero — copy and CTA adapt to role */}
      <section className="bg-hero-gradient relative overflow-hidden rounded-2xl p-6 pt-8 sm:p-10 sm:pt-12">
        <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-signal-200 bg-signal-50 px-3 py-1 font-mono text-xs font-medium text-signal-700">
              <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-signal-500" aria-hidden />
              {copy.eyebrow.toLowerCase()}
            </p>
            <h1 className="mt-4 text-balance text-4xl font-extrabold leading-[0.98] tracking-tighter text-slate-900 sm:text-6xl">
              {"Hey "}
              <span className="highlight">{me?.name.split(" ")[0] ?? "there"}</span>
              {", here's what's moving."}
            </h1>
            <p className="mt-4 max-w-xl text-pretty text-sm leading-relaxed text-slate-600 sm:text-base">
              {copy.blurb({ tasks: myTasks, defects: openDefects, projects: projects.length })}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              {quickActions.map((a, i) => (
                <Link
                  key={a.to}
                  to={a.to}
                  className={
                    i === 0
                      ? "inline-flex h-11 items-center gap-2 rounded-xl bg-signal-500 px-5 text-sm font-semibold text-ink-950 shadow-[0_14px_30px_-12px_rgba(34,211,238,0.8)] transition-all hover:-translate-y-0.5 hover:bg-signal-600"
                      : "inline-flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-900 transition-all hover:-translate-y-0.5 hover:border-signal-300 hover:text-signal-700"
                  }
                >
                  {a.icon} {a.label}
                </Link>
              ))}
            </div>
          </div>
          <PassRateDial rate={executed.length ? passRate : null} executed={executed.length} total={testCases.length} />
        </div>
      </section>

      {/* Role-specific stat cards */}
      {appRole === "qa_engineer" && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-6">
          <StatCard label="My Test Cases" value={myTests.length} icon={<FlaskConical className="h-5 w-5" />} tone="blue" />
          <StatCard label="Ready to Run" value={myTestsNotRun} icon={<PlayCircle className="h-5 w-5" />} tone="amber" />
          <StatCard label="My Failures" value={myFailed} icon={<Bug className="h-5 w-5" />} tone="red" />
          <StatCard label="Blocked" value={myBlocked} icon={<Timer className="h-5 w-5" />} tone="amber" />
          <StatCard label="To Verify" value={defectsToVerify} icon={<ShieldCheck className="h-5 w-5" />} tone="green" />
          <StatCard label="Overall Pass Rate" value={executed.length ? `${passRate}%` : "—"} icon={<Activity className="h-5 w-5" />} tone="blue" />
        </div>
      )}
      {appRole === "developer" && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-6">
          <StatCard label="My Open Tasks" value={myTasks} icon={<CheckSquare className="h-5 w-5" />} tone="blue" />
          <StatCard label="Overdue (Mine)" value={overdueMine} icon={<AlertTriangle className="h-5 w-5" />} tone="red" />
          <StatCard label="In Review" value={inReviewMine} icon={<ClipboardList className="h-5 w-5" />} tone="amber" />
          <StatCard label="Completed by Me" value={myCompleted} icon={<CheckCircle2 className="h-5 w-5" />} tone="green" />
          <StatCard label="Defects on Me" value={myOpenDefects} icon={<Bug className="h-5 w-5" />} tone="red" />
          <StatCard label="Team Pass Rate" value={executed.length ? `${passRate}%` : "—"} icon={<ShieldCheck className="h-5 w-5" />} tone="blue" />
        </div>
      )}
      {appRole === "project_manager" && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-6">
          <StatCard label="Projects I Own" value={managedProjects.length} icon={<FolderKanban className="h-5 w-5" />} tone="blue" />
          <StatCard label="Active Projects" value={activeProjects} icon={<Activity className="h-5 w-5" />} tone="green" />
          <StatCard label="Open Tasks" value={tasks.length - completedTasks} icon={<ListChecks className="h-5 w-5" />} tone="amber" />
          <StatCard label="Team Overdue" value={teamOverdue} icon={<AlertTriangle className="h-5 w-5" />} tone="red" />
          <StatCard label="Active Defects" value={openDefects} icon={<Bug className="h-5 w-5" />} tone="red" />
          <StatCard label="QA Pass Rate" value={executed.length ? `${passRate}%` : "—"} icon={<ShieldCheck className="h-5 w-5" />} tone="blue" />
        </div>
      )}

      {/* Charts row — developer sees throughput, QA sees results, PM sees both */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        {(appRole === "developer" || appRole === "project_manager") && (
          <Card className={appRole === "project_manager" ? "xl:col-span-2" : ""}>
            <CardHeader>
              <CardTitle>Project progress</CardTitle>
              <CardDescription>Share of tasks completed per project</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={projectProgress} barSize={36}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(128,134,170,0.2)" />
                    <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={11} tick={{ fill: "#8a90b4" }} />
                    <YAxis unit="%" tickLine={false} axisLine={false} fontSize={11} tick={{ fill: "#8a90b4" }} domain={[0, 100]} />
                    <Tooltip formatter={(v) => [`${v}%`, "Progress"]} cursor={{ fill: "rgba(34,211,238,0.06)" }} contentStyle={{ borderRadius: 8, fontSize: 12, border: "1px solid rgb(var(--glass-edge) / 0.12)", background: "rgb(var(--surface) / 0.92)", color: "rgb(var(--slate-900))", backdropFilter: "blur(12px)" }} />
                    <Bar dataKey="progress" radius={[4, 4, 0, 0]}>
                      {projectProgress.map((entry, i) => (
                        <Cell key={i} fill={entry.progress >= 80 ? "#2fdc98" : entry.progress >= 40 ? "#22d3ee" : "#ff3d9a"} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        )}

        {appRole === "qa_engineer" ? (
          <Card className="xl:col-span-2">
            <CardHeader>
              <CardTitle>My test queue by status</CardTitle>
              <CardDescription>Where your assigned test cases stand right now</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={[
                      { name: "Passed", value: passed },
                      { name: "Failed", value: myFailed },
                      { name: "Blocked", value: myBlocked },
                      { name: "Not run", value: myTestsNotRun },
                    ].filter((d) => d.value > 0)}
                    layout="vertical"
                    barSize={18}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(128,134,170,0.2)" />
                    <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} fontSize={11} tick={{ fill: "#8a90b4" }} />
                    <YAxis type="category" dataKey="name" tickLine={false} axisLine={false} fontSize={11} tick={{ fill: "#8a90b4" }} width={70} />
                    <Tooltip cursor={{ fill: "rgba(34,211,238,0.06)" }} contentStyle={{ borderRadius: 8, fontSize: 12, border: "1px solid rgb(var(--glass-edge) / 0.12)", background: "rgb(var(--surface) / 0.92)", color: "rgb(var(--slate-900))", backdropFilter: "blur(12px)" }} />
                    <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                      {["passed", "failed", "blocked", "not-run"].map((key) => (
                        <Cell key={key} fill={statusColorMap[key] ?? "#6f7598"} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Task distribution</CardTitle>
              <CardDescription>By status</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={taskDist} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={2}>
                      {taskDist.map((d) => (
                        <Cell key={d.key} fill={STATUS_COLORS[d.key]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12, border: "1px solid rgb(var(--glass-edge) / 0.12)", background: "rgb(var(--surface) / 0.92)", color: "rgb(var(--slate-900))", backdropFilter: "blur(12px)" }} />
                    <Legend iconSize={8} formatter={(v) => <span className="text-xs text-slate-600">{v}</span>} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Role-specific work lists */}
      {appRole === "qa_engineer" && (
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>My test queue</CardTitle>
              <CardDescription>Test cases assigned to you, prioritized by status</CardDescription>
            </div>
            <Link to="/test-cases" className="flex items-center gap-1 text-xs font-medium text-teal-600 hover:text-teal-700">
              All test cases <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {myTests
              .slice()
              .sort((a, b) => (a.status === "failed" ? -1 : b.status === "failed" ? 1 : (b.lastExecutedAt ?? "").localeCompare(a.lastExecutedAt ?? "")))
              .slice(0, 6)
              .map((tc) => (
                <TestQueueRow key={tc.id} tc={tc} />
              ))}
            {myTests.length === 0 && <p className="py-4 text-center text-xs text-slate-400">No test cases assigned to you yet</p>}
          </CardContent>
        </Card>
      )}

      {appRole === "developer" && (
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>My work queue</CardTitle>
              <CardDescription>Tasks and defects assigned to you, most urgent first</CardDescription>
            </div>
            <Link to="/tasks" className="flex items-center gap-1 text-xs font-medium text-teal-600 hover:text-teal-700">
              Open board <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {[
              ...tasks.filter((t) => t.assigneeId === currentUserId && t.status !== "done").map((t) => ({ kind: "task" as const, id: t.id, title: t.title, meta: dueLabel(t.dueDate), overdue: t.dueDate < new Date().toISOString().slice(0, 10), badge: labelize(t.priority), tone: priorityTone[t.priority] })),
              ...myDefects.filter((d) => d.status !== "closed" && d.status !== "resolved").map((d) => ({ kind: "defect" as const, id: d.id, title: d.title, meta: labelize(d.severity), overdue: d.severity === "critical", badge: labelize(d.status), tone: d.severity === "critical" ? ("red" as const) : ("amber" as const) })),
            ]
              .slice(0, 6)
              .map((item) => (
                <div key={`${item.kind}-${item.id}`} className="flex items-center gap-3 rounded-lg border border-slate-100 p-2.5">
                  <span className={`rounded-md p-1.5 ${item.kind === "defect" ? "bg-red-50 text-red-600" : "bg-teal-50 text-teal-600"}`}>
                    {item.kind === "defect" ? <Bug className="h-3.5 w-3.5" /> : <CheckSquare className="h-3.5 w-3.5" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-slate-900">{item.title}</p>
                    <p className="text-[11px] text-slate-500">{item.kind === "task" ? `Task · ${item.meta}` : `Defect ${item.id} · ${item.meta}`}</p>
                  </div>
                  <Badge tone={item.tone}>{item.badge}</Badge>
                </div>
              ))}
            {myTasks === 0 && myDefects.length === 0 && <p className="py-4 text-center text-xs text-slate-400">Nothing assigned to you — nice.</p>}
          </CardContent>
        </Card>
      )}

      {appRole === "project_manager" && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <CardTitle>Projects I own</CardTitle>
                <CardDescription>Progress on the projects you lead</CardDescription>
              </div>
              <Link to="/projects" className="flex items-center gap-1 text-xs font-medium text-teal-600 hover:text-teal-700">
                All projects <ArrowRight className="h-3 w-3" />
              </Link>
            </CardHeader>
            <CardContent className="space-y-3">
              {managedProjects.slice(0, 4).map((p) => {
                const pt = tasks.filter((t) => t.projectId === p.id);
                const done = pt.filter((t) => t.status === "done").length;
                return (
                  <Link key={p.id} to={`/projects/${p.id}`} className="block rounded-lg border border-slate-100 p-3 transition-colors hover:border-teal-200 hover:bg-teal-50/30">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-medium text-slate-900">{p.name}</p>
                      <Badge tone={projectStatusTone[p.status]}>{labelize(p.status)}</Badge>
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <ProgressBar value={percent(done, pt.length)} className="w-28" />
                      <span className="text-[11px] text-slate-500">{percent(done, pt.length)}%</span>
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-400">Due {formatDate(p.deadline)}</p>
                  </Link>
                );
              })}
              {managedProjects.length === 0 && <p className="py-4 text-center text-xs text-slate-400">You don't own any projects yet</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <CardTitle>Delivery risks</CardTitle>
                <CardDescription>Overdue work and hot defects across the team</CardDescription>
              </div>
              <Link to="/reports" className="flex items-center gap-1 text-xs font-medium text-teal-600 hover:text-teal-700">
                Full reports <ArrowRight className="h-3 w-3" />
              </Link>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {tasks
                .filter((t) => t.status !== "done" && t.dueDate < new Date().toISOString().slice(0, 10))
                .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
                .slice(0, 3)
                .map((t) => {
                  const assignee = users.find((u) => u.id === t.assigneeId);
                  return (
                    <div key={t.id} className="flex items-center gap-3 rounded-lg border border-red-100 bg-red-50/40 p-2.5">
                      <span className="rounded-md bg-red-50 p-1.5 text-red-600"><AlertTriangle className="h-3.5 w-3.5" /></span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-medium text-slate-900">{t.title}</p>
                        <p className="text-[11px] text-slate-500">{assignee?.name ?? "Unassigned"} · {dueLabel(t.dueDate)}</p>
                      </div>
                      <Badge tone="red">{labelize(t.priority)}</Badge>
                    </div>
                  );
                })}
              {defects
                .filter((d) => d.status === "open" && (d.severity === "critical" || d.severity === "high"))
                .slice(0, 2)
                .map((d) => (
                  <Link key={d.id} to="/defects" className="flex items-center gap-3 rounded-lg border border-amber-100 bg-amber-50/40 p-2.5 hover:border-amber-200">
                    <span className="rounded-md bg-amber-50 p-1.5 text-amber-600"><Bug className="h-3.5 w-3.5" /></span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-slate-900">{d.id} · {d.title}</p>
                      <p className="text-[11px] text-slate-500">{labelize(d.severity)} · reported {formatDate(d.reportedAt)}</p>
                    </div>
                    <Badge tone="amber">Open</Badge>
                  </Link>
                ))}
              {teamOverdue === 0 && <p className="py-4 text-center text-xs text-emerald-600">Nothing overdue — on track</p>}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Shared context strip — differs in emphasis by role */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        {appRole !== "project_manager" && (
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <CardTitle>Recent projects</CardTitle>
                <CardDescription>Latest workspaces</CardDescription>
              </div>
              <Link to="/projects" className="flex items-center gap-1 text-xs font-medium text-teal-600 hover:text-teal-700">
                View all <ArrowRight className="h-3 w-3" />
              </Link>
            </CardHeader>
            <CardContent className="space-y-3">
              {recentProjects.map((p) => {
                const pt = tasks.filter((t) => t.projectId === p.id);
                const done = pt.filter((t) => t.status === "done").length;
                const members = p.memberIds.map((id) => users.find((u) => u.id === id)).filter(Boolean) as User[];
                return (
                  <Link key={p.id} to={`/projects/${p.id}`} className="block rounded-lg border border-slate-100 p-3 transition-colors hover:border-teal-200 hover:bg-teal-50/30">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-medium text-slate-900">{p.name}</p>
                      <Badge tone={projectStatusTone[p.status]}>{labelize(p.status)}</Badge>
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <ProgressBar value={percent(done, pt.length)} className="w-28" />
                      <span className="text-[11px] text-slate-500">{percent(done, pt.length)}%</span>
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <AvatarStack members={members} />
                      <span className="text-[11px] text-slate-400">Due {formatDate(p.deadline)}</span>
                    </div>
                  </Link>
                );
              })}
            </CardContent>
          </Card>
        )}

        {appRole !== "developer" && (
          <Card>
            <CardHeader>
              <CardTitle>Upcoming deadlines</CardTitle>
              <CardDescription>Open tasks due soonest</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {upcomingDeadlines.map((t) => {
                const overdue = t.dueDate < new Date().toISOString().slice(0, 10);
                return (
                  <div key={t.id} className="flex items-center gap-3 rounded-lg border border-slate-100 p-2.5">
                    <span className={`rounded-md p-1.5 ${overdue ? "bg-red-50 text-red-600" : "bg-slate-100 text-slate-500"}`}>
                      {overdue ? <AlertTriangle className="h-3.5 w-3.5" /> : <CalendarClock className="h-3.5 w-3.5" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-slate-900">{t.title}</p>
                      <p className="text-[11px] text-slate-500">{dueLabel(t.dueDate)}</p>
                    </div>
                    <Badge tone={priorityTone[t.priority]}>{labelize(t.priority)}</Badge>
                  </div>
                );
              })}
              {upcomingDeadlines.length === 0 && <p className="py-4 text-center text-xs text-slate-400">No open tasks</p>}
            </CardContent>
          </Card>
        )}

        {appRole !== "developer" && (
          <Card>
            <CardHeader>
              <CardTitle>Recently executed tests</CardTitle>
              <CardDescription>Latest QA activity</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {recentTests.map((tc) => (
                <Link key={tc.id} to="/test-cases" className="flex items-center gap-3 rounded-lg border border-slate-100 p-2.5 hover:border-teal-200">
                  <span className="rounded-md bg-slate-100 p-1.5 text-slate-500">
                    <FlaskConical className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-slate-900">{tc.title}</p>
                    <p className="text-[11px] text-slate-500">{tc.id} · {formatDate(tc.lastExecutedAt)}</p>
                  </div>
                  <Badge tone={testStatusTone[tc.status]}>{labelize(tc.status)}</Badge>
                </Link>
              ))}
              <Link to="/test-runs" className="flex items-center justify-center gap-1 pt-1 text-xs font-medium text-teal-600 hover:text-teal-700">
                View all test runs <ArrowRight className="h-3 w-3" />
              </Link>
            </CardContent>
          </Card>
        )}
      </div>

      {appRole === "project_manager" && (
        <Card>
          <CardHeader>
            <CardTitle>Team workload</CardTitle>
            <CardDescription>Open tasks per member right now</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {workload.map(({ user, open }) => {
                const max = Math.max(...workload.map((w) => w.open), 1);
                return (
                  <div key={user.id} className="flex items-center gap-3 rounded-lg border border-slate-100 p-3">
                    <Avatar name={user.name} color={user.avatarColor} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-slate-900">{user.name}</p>
                      <p className="text-[11px] text-slate-500">{labelize(user.role)}</p>
                      <ProgressBar value={percent(open, max)} className="mt-1.5" />
                    </div>
                    <span className="text-sm font-semibold text-slate-900">{open}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      <p className="pb-2 text-center text-[11px] text-slate-400">
        {settings.workspace.name} · data stored locally in your browser
      </p>
    </div>
  );
}

function TestQueueRow({ tc }: { tc: TestCase }) {
  return (
    <Link to="/test-cases" className="flex items-center gap-3 rounded-lg border border-slate-100 p-2.5 hover:border-teal-200">
      <span className={`rounded-md p-1.5 ${tc.status === "failed" ? "bg-red-50 text-red-600" : "bg-teal-50 text-teal-600"}`}>
        {tc.status === "failed" ? <Bug className="h-3.5 w-3.5" /> : <FlaskConical className="h-3.5 w-3.5" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium text-slate-900">{tc.title}</p>
        <p className="text-[11px] text-slate-500">{tc.id} · {tc.lastExecutedAt ? `last run ${formatDate(tc.lastExecutedAt)}` : "never run"}</p>
      </div>
      <Badge tone={testStatusTone[tc.status]}>{labelize(tc.status)}</Badge>
    </Link>
  );
}
