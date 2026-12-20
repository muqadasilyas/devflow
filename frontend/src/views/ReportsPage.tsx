import { useEffect, useMemo, useState } from "react";
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { fetchReports, type ProjectReport } from "@/lib/reportsApi";
import { Download, TrendingUp, Bug, Timer, Target } from "lucide-react";
import { useData } from "@/store/DataContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { PageHeader, ProgressBar } from "@/components/ui/primitives";
import { Badge, labelize } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { percent } from "@/lib/utils";
import { TASK_STATUSES, DEFECT_STATUSES } from "@/components/ui/statMeta";

const TASK_STATUS_COLORS: Record<string, string> = {
  todo: "#6f7598",
  "in-progress": "#ff3d9a",
  "in-review": "#22d3ee",
  done: "#2fdc98",
};

const DEFECT_STATUS_COLORS: Record<string, string> = {
  open: "#ff5a5f",
  "in-progress": "#ff3d9a",
  resolved: "#2fdc98",
  closed: "#8a90b4",
};

export default function ReportsPage() {
  const { projects, tasks, users, defects, testCases, testRuns } = useData();
    // Headline numbers come from the backend report of each project.
  const [reports, setReports] = useState<Record<string, ProjectReport>>({});

  useEffect(() => {
    let cancelled = false;
    fetchReports(projects.map((p) => p.id)).then((r) => {
      if (!cancelled) setReports(r);
    });
    return () => {
      cancelled = true;
    };
  }, [projects, tasks, defects, testCases, testRuns]);

  const serverReady = projects.length > 0 && projects.every((p) => reports[p.id]);
  const total = (pick: (r: ProjectReport) => number) =>
    projects.reduce((sum, p) => sum + (reports[p.id] ? pick(reports[p.id]) : 0), 0);
  const projectThroughput = useMemo(
    () =>
      projects.map((p) => {
        const pt = tasks.filter((t) => t.projectId === p.id);
        return {
          name: p.key,
          total: pt.length,
          done: pt.filter((t) => t.status === "done").length,
          inFlight: pt.filter((t) => t.status !== "done").length,
        };
      }),
    [projects, tasks],
  );

  const taskStatusData = useMemo(
    () =>
      TASK_STATUSES.map((s) => ({
        status: labelize(s),
        count: tasks.filter((t) => t.status === s).length,
      })),
    [tasks],
  );

  const defectStatusData = useMemo(
    () =>
      DEFECT_STATUSES.map((s) => ({
        status: labelize(s),
        count: defects.filter((d) => d.status === s).length,
      })),
    [defects],
  );

  const projectHealth = useMemo(
    () =>
      projects.map((p) => {
        const pt = tasks.filter((t) => t.projectId === p.id);
        const done = pt.filter((t) => t.status === "done").length;
        const overdue = pt.filter((t) => t.status !== "done" && t.dueDate < new Date().toISOString().slice(0, 10)).length;
        const pd = defects.filter((d) => d.projectId === p.id && (d.status === "open" || d.status === "in-progress")).length;
        const server = reports[p.id];
        if (server) {
          return {
            project: p,
            total: server.task_metrics.total,
            done: server.task_metrics.completed,
            overdue: server.task_metrics.overdue,
            activeDefects: server.defect_metrics.active,
            completion: Math.round(server.task_metrics.completion_rate),
          };
        }
        return { project: p, total: pt.length, done, overdue, activeDefects: pd, completion: percent(done, pt.length) };
      }),
    [projects, tasks, defects, reports],
  );

  const workload = useMemo(
    () =>
      users
        .filter((u) => u.role !== "viewer")
        .map((u) => {
          const assigned = tasks.filter((t) => t.assigneeId === u.id && t.status !== "done");
          const done = tasks.filter((t) => t.assigneeId === u.id && t.status === "done").length;
          return { user: u, assigned: assigned.length, done };
        })
        .sort((a, b) => b.assigned - a.assigned),
    [users, tasks],
  );

  const maxWorkload = Math.max(...workload.map((w) => w.assigned), 1);

  const localExecuted = testCases.filter((tc) => tc.status !== "not-run").length;
  const localPassed = testCases.filter((tc) => tc.status === "passed").length;
  const localOverdue = tasks.filter((t) => t.status !== "done" && t.dueDate < new Date().toISOString().slice(0, 10)).length;
  const localResolved = defects.filter((d) => d.status === "resolved" || d.status === "closed").length;

  const executed = serverReady ? total((r) => r.test_metrics.executed_test_cases) : localExecuted;
  const passed = serverReady ? total((r) => r.test_metrics.passed) : localPassed;
  const passRate = percent(passed, executed);
  const activeDefects = serverReady
    ? total((r) => r.defect_metrics.active)
    : defects.filter((d) => d.status === "open" || d.status === "in-progress").length;
  const overdueTasks = { length: serverReady ? total((r) => r.task_metrics.overdue) : localOverdue };
  const defectTotal = serverReady ? total((r) => r.defect_metrics.total) : defects.length;
  const resolvedDefects = serverReady ? total((r) => r.defect_metrics.resolved) : localResolved;
  const defectResolution = percent(resolvedDefects, defectTotal);
  
  const exportCsv = () => {
    const rows = [
      ["Project", "Tasks", "Done", "Completion %", "Overdue tasks", "Active defects"],
      ...projectHealth.map((h) => [
        h.project.name, String(h.total), String(h.done), String(h.completion), String(h.overdue), String(h.activeDefects),
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "devflow-project-health.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reports"
        description="Delivery, quality and workload reporting across the workspace"
        actions={
          <Button variant="outline" onClick={exportCsv}>
            <Download className="h-4 w-4" /> Export project CSV
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Test pass rate" value={executed ? `${passRate}%` : "—"} icon={<Target className="h-5 w-5" />} tone="green" />
        <StatCard label="Active defects" value={activeDefects} icon={<Bug className="h-5 w-5" />} tone="red" />
        <StatCard label="Overdue tasks" value={overdueTasks.length} icon={<Timer className="h-5 w-5" />} tone="amber" />
        <StatCard label="Defect resolution" value={`${defectResolution}%`} icon={<TrendingUp className="h-5 w-5" />} tone="blue" />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Task throughput by project</CardTitle>
            <CardDescription>Completed vs in-flight tasks</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={projectThroughput}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(128,134,170,0.2)" />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={11} tick={{ fill: "#8a90b4" }} />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={11} tick={{ fill: "#8a90b4" }} />
                  <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12, border: "1px solid rgb(var(--glass-edge) / 0.12)", background: "rgb(var(--surface) / 0.92)", color: "rgb(var(--slate-900))", backdropFilter: "blur(12px)" }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="done" name="Completed" stackId="a" fill="#8a90b4" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="inFlight" name="In flight" stackId="a" fill="#ff3d9a" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Task status distribution</CardTitle>
            <CardDescription>All {tasks.length} tasks in the workspace</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={taskStatusData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(128,134,170,0.2)" />
                  <XAxis dataKey="status" tickLine={false} axisLine={false} fontSize={11} tick={{ fill: "#8a90b4" }} />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={11} tick={{ fill: "#8a90b4" }} />
                  <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12, border: "1px solid rgb(var(--glass-edge) / 0.12)", background: "rgb(var(--surface) / 0.92)", color: "rgb(var(--slate-900))", backdropFilter: "blur(12px)" }} />
                  <Bar dataKey="count" name="Tasks" radius={[4, 4, 0, 0]}>
                    {taskStatusData.map((entry, i) => (
                      <Cell key={entry.status} fill={Object.values(TASK_STATUS_COLORS)[i]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Defects by status</CardTitle>
            <CardDescription>{defects.length} defects tracked in total</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={defectStatusData}
                    dataKey="count"
                    nameKey="status"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={2}
                  >
                    {defectStatusData.map((entry, i) => (
                      <Cell key={entry.status} fill={Object.values(DEFECT_STATUS_COLORS)[i]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12, border: "1px solid rgb(var(--glass-edge) / 0.12)", background: "rgb(var(--surface) / 0.92)", color: "rgb(var(--slate-900))", backdropFilter: "blur(12px)" }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Workload by team member</CardTitle>
            <CardDescription>Open (not done) tasks currently assigned</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {workload.map((w) => (
              <div key={w.user.id}>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">{w.user.name}</span>
                  <span className="text-slate-500">
                    <span className="font-semibold text-slate-900">{w.assigned}</span> open · {w.done} done
                  </span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${w.assigned > maxWorkload * 0.66 ? "bg-red-500" : w.assigned > maxWorkload * 0.33 ? "bg-amber-500" : "bg-blue-500"}`}
                    style={{ width: `${Math.max((w.assigned / maxWorkload) * 100, 3)}%` }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Project health</CardTitle>
          <CardDescription>Completion, overdue work and open defects per project</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
                  <th className="pb-2 pr-4 font-medium">Project</th>
                  <th className="pb-2 pr-4 font-medium">Status</th>
                  <th className="pb-2 pr-4 font-medium">Tasks</th>
                  <th className="pb-2 pr-4 font-medium">Completion</th>
                  <th className="pb-2 pr-4 font-medium">Overdue</th>
                  <th className="pb-2 font-medium">Active defects</th>
                </tr>
              </thead>
              <tbody>
                {projectHealth.map((h) => (
                  <tr key={h.project.id} className="border-b border-slate-50 last:border-0">
                    <td className="py-2.5 pr-4">
                      <p className="text-xs font-medium text-slate-900">{h.project.name}</p>
                      <p className="text-[10px] text-slate-400">{h.project.key}</p>
                    </td>
                    <td className="py-2.5 pr-4"><Badge tone={h.project.status === "active" ? "blue" : h.project.status === "completed" ? "green" : "gray"}>{labelize(h.project.status)}</Badge></td>
                    <td className="py-2.5 pr-4 text-xs text-slate-600">{h.done} of {h.total} done</td>
                    <td className="py-2.5 pr-4">
                      <div className="flex items-center gap-2">
                        <ProgressBar value={h.completion} className="w-20" />
                        <span className="text-xs font-medium text-slate-700">{h.completion}%</span>
                      </div>
                    </td>
                    <td className="py-2.5 pr-4">
                      {h.overdue > 0 ? <Badge tone="red">{h.overdue} overdue</Badge> : <Badge tone="green">On track</Badge>}
                    </td>
                    <td className="py-2.5">
                      {h.activeDefects > 0 ? <Badge tone="amber">{h.activeDefects} open</Badge> : <Badge tone="green">None</Badge>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[11px] text-slate-400">
            Based on {tasks.length} tasks, {testCases.length} test cases in {testRuns.length} runs and {defects.length} defects.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
