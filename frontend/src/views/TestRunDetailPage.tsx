import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CircleCheck as CheckCircle2, Circle as XCircle, CirclePause as PauseCircle, Circle, Bug } from "lucide-react";
import { useData } from "@/store/DataContext";
import { PageHeader, EmptyState } from "@/components/ui/primitives";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge, labelize, testStatusTone } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { Textarea } from "@/components/ui/Input";
import { formatDate, percent } from "@/lib/utils";
import type { TestRunResult } from "@/types";

const RESULT_OPTIONS: { value: NonNullable<TestRunResult["status"]>; label: string; icon: React.ReactNode }[] = [
  { value: "passed", label: "Passed", icon: <CheckCircle2 className="h-3.5 w-3.5" /> },
  { value: "failed", label: "Failed", icon: <XCircle className="h-3.5 w-3.5" /> },
  { value: "blocked", label: "Blocked", icon: <PauseCircle className="h-3.5 w-3.5" /> },
];

export default function TestRunDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { testRuns, testCases, projects, users, updateTestRun, createDefect } = useData();
  const run = testRuns.find((r) => r.id === id);
  const [openCaseId, setOpenCaseId] = useState<string | null>(null);

  if (!run) {
    return (
      <EmptyState
        icon={<XCircle className="h-6 w-6" />}
        title="Test run not found"
        message="This run may have been deleted."
        action={<Button variant="outline" onClick={() => navigate("/test-runs")}>Back to test runs</Button>}
      />
    );
  }

  const project = projects.find((p) => p.id === run.projectId);
  const executor = users.find((u) => u.id === run.executedById);
  const cases = run.testCaseIds.map((tcId) => testCases.find((tc) => tc.id === tcId)).filter((tc) => tc !== undefined);

  const stats = {
    passed: cases.filter((tc) => run.results[tc.id]?.status === "passed").length,
    failed: cases.filter((tc) => run.results[tc.id]?.status === "failed").length,
    blocked: cases.filter((tc) => run.results[tc.id]?.status === "blocked").length,
    notRun: cases.filter((tc) => !run.results[tc.id]).length,
  };
  const passRate = percent(stats.passed, cases.length);

  const setResult = (caseId: string, status: NonNullable<TestRunResult["status"]>) => {
    updateTestRun(run.id, {
      results: {
        ...run.results,
        [caseId]: {
          status,
          actualResult: run.results[caseId]?.actualResult ?? testCases.find((tc) => tc.id === caseId)?.actualResult ?? "",
          notes: run.results[caseId]?.notes ?? "",
          executedAt: new Date().toISOString().slice(0, 10),
        },
      },
    });
  };

  const setCaseNotes = (caseId: string, field: "actualResult" | "notes", value: string) => {
    const existing = run.results[caseId];
        if (!existing) return; // choose Passed, Failed or Blocked first
    updateTestRun(run.id, {
      results: {
        ...run.results,
        [caseId]: {
          status: existing?.status ?? "passed",
          actualResult: field === "actualResult" ? value : existing?.actualResult ?? "",
          notes: field === "notes" ? value : existing?.notes ?? "",
          executedAt: existing?.executedAt ?? new Date().toISOString().slice(0, 10),
        },
      },
    });
  };

  const reportDefect = (caseId: string) => {
    const tc = testCases.find((t) => t.id === caseId);
    if (!tc) return;
    createDefect(
      {
        title: `${tc.title} — failed in ${run.name}`,
        description: tc.actualResult || `Test case ${tc.id} failed during "${run.name}".`,
        severity: tc.priority === "critical" ? "critical" : tc.priority === "high" ? "high" : "medium",
        priority: tc.priority,
        status: "open",
        assigneeId: tc.assigneeId,
        reporterId: run.executedById,
        projectId: run.projectId,
        testCaseId: caseId,
        stepsToReproduce: tc.steps.map((s, i) => `${i + 1}. ${s}`).join("\n"),
      },
      true,
    );
  };

  return (
    <div className="space-y-5">
      <Link to="/test-runs" className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-blue-600">
        <ArrowLeft className="h-3.5 w-3.5" /> All test runs
      </Link>

      <PageHeader
        title={run.name}
        description={`${project?.name ?? "—"} · executed ${formatDate(run.executionDate)}${executor ? ` by ${executor.name}` : ""}${run.notes ? ` · ${run.notes}` : ""}`}
        actions={
          <div className="flex items-center gap-2 rounded-lg bg-white px-4 py-2 shadow-sm ring-1 ring-slate-200">
            <span className="text-[11px] font-medium uppercase tracking-wide text-slate-400">Pass rate</span>
            <span className={`text-lg font-semibold ${stats.failed > 0 ? "text-amber-600" : "text-emerald-600"}`}>{passRate}%</span>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: "Passed", value: stats.passed, icon: <CheckCircle2 className="h-5 w-5" />, tone: "text-emerald-600 bg-emerald-50" },
          { label: "Failed", value: stats.failed, icon: <XCircle className="h-5 w-5" />, tone: "text-red-600 bg-red-50" },
          { label: "Blocked", value: stats.blocked, icon: <PauseCircle className="h-5 w-5" />, tone: "text-amber-600 bg-amber-50" },
          { label: "Not run", value: stats.notRun, icon: <Circle className="h-5 w-5" />, tone: "text-slate-500 bg-slate-100" },
        ].map((s) => (
          <div key={s.label} className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <span className={`flex h-10 w-10 items-center justify-center rounded-lg ${s.tone}`}>{s.icon}</span>
            <div>
              <p className="text-xl font-semibold text-slate-900">{s.value}</p>
              <p className="text-[11px] text-slate-500">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {cases.length === 0 ? (
        <EmptyState
          icon={<Circle className="h-6 w-6" />}
          title="No test cases in this run"
          message="Edit the run to add test cases, or create a new run."
        />
      ) : (
        <div className="space-y-2">
          {cases.map((tc, index) => {
            const result = run.results[tc.id];
            const assignee = users.find((u) => u.id === tc.assigneeId);
            const isOpen = openCaseId === tc.id;
            const linkedDefect = result?.status === "failed";
            return (
              <div key={tc.id} className="rounded-lg border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-wrap items-center gap-3 p-4">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[10px] font-semibold text-slate-500">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">{tc.title}</p>
                    <p className="text-[11px] text-slate-500">
                      {tc.id} · {labelize(tc.type)} · {labelize(tc.priority)}
                    </p>
                  </div>
                  {result ? (
                    <Badge tone={testStatusTone[result.status]}>{labelize(result.status)}</Badge>
                  ) : (
                    <Badge tone="gray">Not run</Badge>
                  )}
                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    {RESULT_OPTIONS.map((opt) => (
                      <Button
                        key={opt.value}
                        size="sm"
                        variant={result?.status === opt.value ? "primary" : "secondary"}
                        onClick={() => setResult(tc.id, opt.value)}
                      >
                        {opt.icon} {opt.label}
                      </Button>
                    ))}
                    <button
                      onClick={() => setOpenCaseId(isOpen ? null : tc.id)}
                      className="ml-1 rounded p-1.5 text-[11px] font-medium text-blue-600 hover:bg-blue-50"
                    >
                      {isOpen ? "Hide details" : "Details"}
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="space-y-3 border-t border-slate-100 bg-slate-50/50 p-4">
                    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Steps</p>
                        <ol className="mt-1.5 space-y-1.5">
                          {tc.steps.map((s, i) => (
                            <li key={i} className="flex gap-2 text-xs text-slate-700">
                              <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-blue-100 text-[9px] font-semibold text-blue-700">{i + 1}</span>
                              {s}
                            </li>
                          ))}
                        </ol>
                        <p className="mt-3 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Expected result</p>
                        <p className="mt-1 text-xs text-emerald-700">{tc.expectedResult || "—"}</p>
                      </div>
                      <div className="space-y-3">
                        <label className="block">
                          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Actual result</span>
                                                    <Textarea
                            key={`actual-${tc.id}-${result?.actualResult ?? ""}`}
                            rows={2}
                            className="mt-1"
                            disabled={!result}
                            defaultValue={result?.actualResult ?? ""}
                            onBlur={(e) => {
                              if (e.target.value !== (result?.actualResult ?? "")) setCaseNotes(tc.id, "actualResult", e.target.value);
                            }}
                            placeholder={result ? "What actually happened..." : "Choose Passed, Failed or Blocked first"}
                          />
                        </label>
                        <label className="block">
                          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Notes</span>
                                                    <Textarea
                            key={`notes-${tc.id}-${result?.notes ?? ""}`}
                            rows={2}
                            className="mt-1"
                            disabled={!result}
                            defaultValue={result?.notes ?? ""}
                            onBlur={(e) => {
                              if (e.target.value !== (result?.notes ?? "")) setCaseNotes(tc.id, "notes", e.target.value);
                            }}
                            placeholder={result ? "Follow-up actions, links..." : "Choose Passed, Failed or Blocked first"}
                          />
                        </label>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5">
                            {assignee && <Avatar name={assignee.name} color={assignee.avatarColor} size="xs" />}
                            <span className="text-[11px] text-slate-500">{assignee?.name ?? "Unassigned"}</span>
                          </div>
                          {result?.status === "failed" && (
                            linkedDefect ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-red-600">
                                <Bug className="h-3.5 w-3.5" /> Defect can be reported from the Defects page
                              </span>
                            ) : (
                              <Button size="sm" variant="outline" onClick={() => reportDefect(tc.id)}>
                                <Bug className="h-3 w-3" /> Report defect
                              </Button>
                            )
                          )}
                        </div>
                        {result?.executedAt && (
                          <p className="text-[10px] text-slate-400">Result recorded {formatDate(result.executedAt)}</p>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Run summary</CardTitle>
          <CardDescription>Notes recorded for this test run</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm leading-relaxed text-slate-700">{run.notes || "No notes were added for this run."}</p>
          {stats.failed > 0 && (
            <Link
              to="/defects"
              className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-red-100 bg-red-50/50 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50"
            >
              <Bug className="h-3.5 w-3.5" /> {stats.failed} failed test{stats.failed === 1 ? "" : "s"} — review related defects
            </Link>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
