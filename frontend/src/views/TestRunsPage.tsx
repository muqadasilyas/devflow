import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, ClipboardList, Pencil, Trash2, ChevronRight } from "lucide-react";
import { useData } from "@/store/DataContext";
import { PageHeader, SearchInput, Modal, ConfirmDialog, EmptyState, ProgressBar } from "@/components/ui/primitives";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { Field, Input, Select, Textarea } from "@/components/ui/Input";
import { formatDate, percent } from "@/lib/utils";
import type { TestRun } from "@/types";

function TestRunForm({
  open,
  onClose,
  initial,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  initial?: TestRun;
  onSave: (data: Omit<TestRun, "id" | "results">) => void;
}) {
  const { projects, users, testCases } = useData();
  const [name, setName] = useState(initial?.name ?? "");
  const [projectId, setProjectId] = useState(initial?.projectId ?? projects[0]?.id ?? "");
  const [executionDate, setExecutionDate] = useState(initial?.executionDate ?? new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [selected, setSelected] = useState<string[]>(initial?.testCaseIds ?? []);
const [formError, setFormError] = useState("");
  const available = testCases.filter((tc) => tc.projectId === projectId);

  const toggle = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? "Edit test run" : "Create test run"}
      width="max-w-xl"
      footer={
        <>
       {formError && <p role="alert" className="mr-auto self-center text-xs text-red-600">{formError}</p>}
<Button variant="outline" onClick={() => { setFormError(""); onClose(); }}>Cancel</Button>
          <Button
            onClick={() => {
        if (!name.trim() || !projectId || selected.length === 0)  return setFormError("Enter a run name, choose a project and select a test case.");
              onSave({
                name: name.trim(),
                projectId,
                executedById: initial?.executedById ?? "",
                executionDate,
                testCaseIds: selected,
                notes,
              });
              onClose();
            }}
          >
            {initial ? "Save changes" : "Create run"}
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Run name" className="sm:col-span-2">
          <Input value={name} maxLength={100} onChange={(e) => setName(e.target.value)} placeholder="e.g. Checkout regression — Sprint 25" />
        </Field>
        <Field label="Project">
          <Select
            value={projectId}
            onChange={(e) => {
              setProjectId(e.target.value);
              setSelected((s) => s.filter((id) => testCases.some((tc) => tc.id === id && tc.projectId === e.target.value)));
            }}
          >
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
        </Field>
        
        <Field label="Execution date">
          <Input type="date" value={executionDate} onChange={(e) => setExecutionDate(e.target.value)} />
        </Field>
        <Field label="Notes" className="sm:col-span-2">
          <Textarea rows={2} value={notes} maxLength={500} onChange={(e) => setNotes(e.target.value)} placeholder="Context for this run..." />
        </Field>
        <Field label="Test cases" hint={`${selected.length} selected`} className="sm:col-span-2">
          <div className="max-h-48 space-y-1 overflow-y-auto rounded-md border border-slate-200 p-2">
            {available.length === 0 && <p className="p-2 text-xs text-slate-400">No test cases for this project yet.</p>}
            {available.map((tc) => (
              <label key={tc.id} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-xs hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={selected.includes(tc.id)}
                  onChange={() => toggle(tc.id)}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600"
                />
                <span className="font-mono text-[10px] text-slate-400">{tc.id}</span>
                <span className="truncate text-slate-700">{tc.title}</span>
              </label>
            ))}
          </div>
        </Field>
      </div>
    </Modal>
  );
}

export default function TestRunsPage() {
  const { testRuns, projects, users, createTestRun, updateTestRun, deleteTestRun } = useData();
  const [search, setSearch] = useState("");
  const [projectFilter, setProjectFilter] = useState("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<TestRun | undefined>();
  const [deleting, setDeleting] = useState<TestRun | undefined>();

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return testRuns
      .filter((r) => r.name.toLowerCase().includes(q) && (projectFilter === "all" || r.projectId === projectFilter))
      .sort((a, b) => b.executionDate.localeCompare(a.executionDate));
  }, [testRuns, search, projectFilter]);

  const runStats = (run: TestRun) => {
    const total = run.testCaseIds.length;
    const byStatus = (s: string) => run.testCaseIds.filter((id) => run.results[id]?.status === s).length;
    return {
      total,
      passed: byStatus("passed"),
      failed: byStatus("failed"),
      blocked: byStatus("blocked"),
      notRun: total - byStatus("passed") - byStatus("failed") - byStatus("blocked"),
      rate: percent(byStatus("passed"), total),
    };
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Test Runs"
        description="Group test cases into runs and track execution results"
        actions={
          <Button onClick={() => { setEditing(undefined); setFormOpen(true); }}>
            <Plus className="h-4 w-4" /> New test run
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <SearchInput value={search} onChange={setSearch} placeholder="Search test runs..." className="w-full sm:w-64" />
        <Select value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)} className="w-44">
          <option value="all">All projects</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="h-6 w-6" />}
          title="No test runs found"
          message="Create a run to execute a batch of test cases and record results in one place."
          action={<Button onClick={() => { setEditing(undefined); setFormOpen(true); }}><Plus className="h-4 w-4" /> New test run</Button>}
        />
      ) : (
        <div className="space-y-2">
          {filtered.map((run) => {
            const s = runStats(run);
            const project = projects.find((p) => p.id === run.projectId);
            const executor = users.find((u) => u.id === run.executedById);
            return (
              <div key={run.id} className="rounded-lg border border-slate-200 bg-white shadow-sm transition hover:border-slate-300">
                <div className="flex flex-wrap items-center gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <Link to={`/test-runs/${run.id}`} className="text-sm font-medium text-slate-900 hover:text-blue-600">
                      {run.name}
                    </Link>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {project?.name ?? "—"} · {formatDate(run.executionDate)} · {s.total} test case{s.total === 1 ? "" : "s"}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <Badge tone="green">{s.passed} passed</Badge>
                    <Badge tone="red">{s.failed} failed</Badge>
                    {s.blocked > 0 && <Badge tone="amber">{s.blocked} blocked</Badge>}
                    {s.notRun > 0 && <Badge tone="gray">{s.notRun} not run</Badge>}
                  </div>
                  <div className="flex w-28 items-center gap-2">
                    <ProgressBar value={s.rate} className="w-14" />
                    <span className="text-xs font-medium text-slate-700">{s.rate}%</span>
                  </div>
                  {executor && <Avatar name={executor.name} color={executor.avatarColor} size="xs" />}
                  <div className="flex items-center gap-1">
                    <button onClick={() => { setEditing(run); setFormOpen(true); }} className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-blue-600" aria-label={`Edit ${run.name}`}>
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button onClick={() => setDeleting(run)} className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-red-600" aria-label={`Delete ${run.name}`}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                    <Link to={`/test-runs/${run.id}`} className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-blue-600" aria-label={`Open ${run.name}`}>
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <TestRunForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        initial={editing}
        onSave={(data) => {
          if (editing) updateTestRun(editing.id, data);
          else createTestRun(data);
        }}
      />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(undefined)}
        onConfirm={() => deleting && deleteTestRun(deleting.id)}
        title="Delete test run"
        message={`Delete "${deleting?.name}"? Recorded results for this run will be lost. This action cannot be undone.`}
      />
    </div>
  );
}
