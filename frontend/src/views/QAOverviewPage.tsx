import { Link } from "react-router-dom";
import { FlaskConical, CircleCheck as CheckCircle2, Circle as XCircle, CirclePause as PauseCircle, Circle, Trophy, ArrowRight, CirclePlay as PlayCircle, Bug } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useData } from "@/store/DataContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { Badge } from "@/components/ui/Badge";
import { PageHeader, ProgressBar } from "@/components/ui/primitives";
import { formatDate, percent } from "@/lib/utils";

export default function QAOverviewPage() {
  const { testCases, testRuns, defects, users, projects } = useData();

  const passed = testCases.filter((tc) => tc.status === "passed").length;
  const failed = testCases.filter((tc) => tc.status === "failed").length;
  const blocked = testCases.filter((tc) => tc.status === "blocked").length;
  const notRun = testCases.filter((tc) => tc.status === "not-run").length;
  const executed = testCases.length - notRun;
  const passRate = percent(passed, executed);

  // trend of pass rate over the last 6 weeks, derived from execution dates
  const trend = Array.from({ length: 6 }, (_, i) => {
    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - (6 - i) * 7);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 7);
    const inWeek = testCases.filter((tc) => {
      if (!tc.lastExecutedAt) return false;
      const d = new Date(tc.lastExecutedAt + "T00:00:00");
      return d >= weekStart && d < weekEnd && tc.status !== "not-run";
    });
    const p = inWeek.filter((tc) => tc.status === "passed").length;
    return {
      week: weekStart.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      "Pass rate": inWeek.length ? percent(p, inWeek.length) : null,
      "Tests run": inWeek.length,
    };
  });

  const recentRuns = [...testRuns].sort((a, b) => b.executionDate.localeCompare(a.executionDate)).slice(0, 4);

  const runStats = (runId: string) => {
    const run = testRuns.find((r) => r.id === runId);
    if (!run) return { passed: 0, failed: 0, blocked: 0, total: 0, rate: 0 };
    const total = run.testCaseIds.length;
    const p = run.testCaseIds.filter((id) => run.results[id]?.status === "passed").length;
    const f = run.testCaseIds.filter((id) => run.results[id]?.status === "failed").length;
    const b = run.testCaseIds.filter((id) => run.results[id]?.status === "blocked").length;
    return { passed: p, failed: f, blocked: b, total, rate: percent(p, total) };
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Quality Assurance"
        description="Live quality metrics across all projects"
        actions={
          <div className="flex gap-2">
            <Link to="/test-cases" className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50">
              <FlaskConical className="h-4 w-4" /> Test cases
            </Link>
            <Link to="/test-runs" className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-600 px-3 text-sm font-medium text-ink-950 hover:bg-blue-700">
              <PlayCircle className="h-4 w-4" /> Test runs
            </Link>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-6">
        <StatCard label="Total Test Cases" value={testCases.length} icon={<FlaskConical className="h-5 w-5" />} tone="blue" />
        <StatCard label="Passed" value={passed} icon={<CheckCircle2 className="h-5 w-5" />} tone="green" />
        <StatCard label="Failed" value={failed} icon={<XCircle className="h-5 w-5" />} tone="red" />
        <StatCard label="Blocked" value={blocked} icon={<PauseCircle className="h-5 w-5" />} tone="amber" />
        <StatCard label="Not Run" value={notRun} icon={<Circle className="h-5 w-5" />} tone="slate" />
        <StatCard label="Pass Rate" value={executed ? `${passRate}%` : "—"} icon={<Trophy className="h-5 w-5" />} tone="blue" />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>QA trend</CardTitle>
            <CardDescription>Pass rate and test volume over the last 6 weeks</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trend}>
                  <defs>
                    <linearGradient id="passGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.25} />
                      <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(128,134,170,0.2)" />
                  <XAxis dataKey="week" tickLine={false} axisLine={false} fontSize={11} tick={{ fill: "#8a90b4" }} />
                  <YAxis yAxisId="rate" domain={[0, 100]} unit="%" tickLine={false} axisLine={false} fontSize={11} tick={{ fill: "#8a90b4" }} />
                  <YAxis yAxisId="vol" orientation="right" allowDecimals={false} tickLine={false} axisLine={false} fontSize={11} tick={{ fill: "#6f7598" }} />
                  <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12, border: "1px solid rgb(var(--glass-edge) / 0.12)", background: "rgb(var(--surface) / 0.92)", color: "rgb(var(--slate-900))", backdropFilter: "blur(12px)" }} />
                  <Area yAxisId="rate" type="monotone" dataKey="Pass rate" stroke="#22d3ee" strokeWidth={2} fill="url(#passGrad)" connectNulls />
                  <Area yAxisId="vol" type="monotone" dataKey="Tests run" stroke="#6f7598" strokeWidth={1.5} strokeDasharray="4 4" fill="transparent" connectNulls />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>QA health by status</CardTitle>
            <CardDescription>Execution share of {testCases.length} test cases</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              { label: "Passed", value: passed, color: "bg-emerald-500", text: "text-emerald-600" },
              { label: "Failed", value: failed, color: "bg-red-500", text: "text-red-600" },
              { label: "Blocked", value: blocked, color: "bg-amber-500", text: "text-amber-600" },
              { label: "Not run", value: notRun, color: "bg-slate-300", text: "text-slate-500" },
            ].map((row) => (
              <div key={row.label}>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600">{row.label}</span>
                  <span className={`font-semibold ${row.text}`}>{percent(row.value, testCases.length)}%</span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div className={`h-full rounded-full ${row.color}`} style={{ width: `${percent(row.value, testCases.length)}%` }} />
                </div>
              </div>
            ))}
            <div className="flex items-center justify-between rounded-lg bg-slate-50 p-3">
              <div>
                <p className="text-xs font-medium text-slate-900">Overall pass rate</p>
                <p className="text-[11px] text-slate-500">{passed} of {executed} executed tests passed</p>
              </div>
              <span className="text-2xl font-semibold text-emerald-600">{executed ? `${passRate}%` : "—"}</span>
            </div>
            <Link to="/defects" className="flex items-center justify-between rounded-lg border border-red-100 bg-red-50/50 p-3 hover:bg-red-50">
              <div className="flex items-center gap-2">
                <Bug className="h-4 w-4 text-red-500" />
                <div>
                  <p className="text-xs font-medium text-slate-900">{defects.filter((d) => d.status === "open" || d.status === "in-progress").length} active defects</p>
                  <p className="text-[11px] text-slate-500">From failed tests and exploratory QA</p>
                </div>
              </div>
              <ArrowRight className="h-3.5 w-3.5 text-red-400" />
            </Link>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle>Recent test executions</CardTitle>
            <CardDescription>Latest test runs across all projects</CardDescription>
          </div>
          <Link to="/test-runs" className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700">
            View all <ArrowRight className="h-3 w-3" />
          </Link>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
                  <th className="pb-2 pr-4 font-medium">Run</th>
                  <th className="pb-2 pr-4 font-medium">Project</th>
                  <th className="pb-2 pr-4 font-medium">Executed by</th>
                  <th className="pb-2 pr-4 font-medium">Date</th>
                  <th className="pb-2 pr-4 font-medium">Results</th>
                  <th className="pb-2 font-medium">Pass rate</th>
                </tr>
              </thead>
              <tbody>
                {recentRuns.map((r) => {
                  const s = runStats(r.id);
                  const project = projects.find((p) => p.id === r.projectId);
                  const user = users.find((u) => u.id === r.executedById);
                  return (
                    <tr key={r.id} className="border-b border-slate-50 last:border-0">
                      <td className="py-2.5 pr-4">
                        <Link to={`/test-runs/${r.id}`} className="text-xs font-medium text-slate-900 hover:text-blue-600">{r.name}</Link>
                      </td>
                      <td className="py-2.5 pr-4 text-xs text-slate-600">{project?.key ?? "—"}</td>
                      <td className="py-2.5 pr-4 text-xs text-slate-600">{user?.name ?? "—"}</td>
                      <td className="py-2.5 pr-4 text-xs text-slate-600">{formatDate(r.executionDate)}</td>
                      <td className="py-2.5 pr-4">
                        <div className="flex gap-1">
                          <Badge tone="green">{s.passed}P</Badge>
                          <Badge tone="red">{s.failed}F</Badge>
                          <Badge tone="amber">{s.blocked}B</Badge>
                        </div>
                      </td>
                      <td className="py-2.5">
                        <div className="flex items-center gap-2">
                          <ProgressBar value={s.rate} className="w-16" />
                          <span className="text-xs font-medium text-slate-700">{s.rate}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
