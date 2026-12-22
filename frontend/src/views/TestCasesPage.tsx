import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FlaskConical, Pencil, Trash2, Plus, Play, ChevronDown, ChevronUp } from "lucide-react";
import { useData } from "@/store/DataContext";
import { PageHeader, SearchInput, Modal, ConfirmDialog, EmptyState } from "@/components/ui/primitives";
import { Button } from "@/components/ui/Button";
import { Badge, priorityTone, testStatusTone, testTypeTone, labelize } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { Field, Input, Textarea, Select } from "@/components/ui/Input";
import { formatDate } from "@/lib/utils";
import { PRIORITIES, TEST_TYPES } from "@/components/ui/statMeta";
import { ExecuteTestModal } from "@/components/qa/ExecuteTestModal";
import type { TestCase, TestStatus, TestType, Priority } from "@/types";

const TEST_STATUSES: TestStatus[] = ["not-run", "passed", "failed", "blocked"];

function TestCaseForm({
  open,
  onClose,
  initial,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  initial?: TestCase;
  onSave: (data: Omit<TestCase, "id" | "lastExecutedAt">) => void;
}) {
  const { users, projects } = useData();
  const [form, setForm] = useState(() => ({
    title: initial?.title ?? "",
    description: initial?.description ?? "",
    preconditions: initial?.preconditions ?? "",
    steps: (initial?.steps ?? []).join("\n"),
    expectedResult: initial?.expectedResult ?? "",
    actualResult: initial?.actualResult ?? "",
    priority: (initial?.priority ?? "medium") as Priority,
    type: (initial?.type ?? "functional") as TestType,
    assigneeId: initial?.assigneeId ?? "",
    projectId: initial?.projectId ?? projects[0]?.id ?? "",
    status: (initial?.status ?? "not-run") as TestStatus,
  }));
const [formError, setFormError] = useState("");
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? "Edit test case" : "Create test case"}
      width="max-w-2xl"
      footer={
        <>
        {formError && <p role="alert" className="mr-auto self-center text-xs text-red-600">{formError}</p>}
<Button variant="outline" onClick={() => { setFormError(""); onClose(); }}>Cancel</Button>
          <Button
            onClick={() => {
          if (!form.title.trim() || !form.description.trim() || !form.steps.trim() || !form.expectedResult.trim()) return setFormError("Enter a title, description, steps and expected result.");
              onSave({
                title: form.title.trim(),
                description: form.description,
                preconditions: form.preconditions,
                steps: form.steps.split("\n").map((s) => s.trim()).filter(Boolean),
                expectedResult: form.expectedResult,
                actualResult: form.actualResult,
                priority: form.priority,
                type: form.type,
                assigneeId: form.assigneeId,
                projectId: form.projectId,
                status: form.status,
              });
              onClose();
            }}
          >
            {initial ? "Save changes" : "Create test case"}
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Test title" className="sm:col-span-2">
          <Input value={form.title} maxLength={100} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Guest checkout with credit card" />
        </Field>
        <Field label="Description"  className="sm:col-span-2">
          <Textarea rows={2} value={form.description} maxLength={300} onChange={(e) => set("description", e.target.value)} />
        </Field>
        <Field label="Preconditions" className="sm:col-span-2">
          <Input value={form.preconditions} maxLength={500} onChange={(e) => set("preconditions", e.target.value)} placeholder="What must be true before running this test" />
        </Field>
        <Field label="Test steps" className="sm:col-span-2" hint="One step per line">
          <Textarea rows={4} value={form.steps} maxLength={2000} onChange={(e) => set("steps", e.target.value)} placeholder={"Add product to cart\nProceed to checkout"} />
        </Field>
        <Field label="Expected result" className="sm:col-span-2">
          <Textarea rows={2} value={form.expectedResult} maxLength={500} onChange={(e) => set("expectedResult", e.target.value)} />
        </Field>
        <Field label="Actual result" className="sm:col-span-2">
          <Textarea rows={2} value={form.actualResult} maxLength={1000} onChange={(e) => set("actualResult", e.target.value)} />
        </Field>
        <Field label="Project">
                    <Select
            value={form.projectId}
            onChange={(e) => setForm((f) => ({ ...f, projectId: e.target.value, assigneeId: "" }))}
          >
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
        </Field>
        <Field label="Assigned QA engineer">
          <Select value={form.assigneeId} onChange={(e) => set("assigneeId", e.target.value)}>
                        <option value="">Unassigned</option>
            {users.filter((u) => u.role === "qa-engineer" && projects.find((p) => p.id === form.projectId)?.memberIds.includes(u.id)).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </Select>
        </Field>
        <Field label="Test type">
          <Select value={form.type} onChange={(e) => set("type", e.target.value as TestType)}>
            {TEST_TYPES.map((t) => <option key={t} value={t}>{labelize(t)}</option>)}
          </Select>
        </Field>
        <Field label="Priority">
          <Select value={form.priority} onChange={(e) => set("priority", e.target.value as Priority)}>
            {PRIORITIES.map((p) => <option key={p} value={p}>{labelize(p)}</option>)}
          </Select>
        </Field>
        <Field label="Execution status">
          <Select value={form.status} onChange={(e) => set("status", e.target.value as TestStatus)}>
            {TEST_STATUSES.map((s) => <option key={s} value={s}>{labelize(s)}</option>)}
          </Select>
        </Field>
      </div>
    </Modal>
  );
}

export default function TestCasesPage() {
  const { testCases, users, projects, createTestCase, updateTestCase, deleteTestCase } = useData();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [projectFilter, setProjectFilter] = useState("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<TestCase | undefined>();
  const [deleting, setDeleting] = useState<TestCase | undefined>();
  const [executing, setExecuting] = useState<TestCase | undefined>();
  const [expanded, setExpanded] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return testCases.filter(
      (tc) =>
        (tc.title.toLowerCase().includes(q) || tc.id.includes(q)) &&
        (statusFilter === "all" || tc.status === statusFilter) &&
        (typeFilter === "all" || tc.type === typeFilter) &&
        (priorityFilter === "all" || tc.priority === priorityFilter) &&
        (projectFilter === "all" || tc.projectId === projectFilter),
    );
  }, [testCases, search, statusFilter, typeFilter, priorityFilter, projectFilter]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Test Cases"
        description={`${testCases.length} test case${testCases.length === 1 ? "" : "s"} in the library`}
        actions={
          <Button onClick={() => { setEditing(undefined); setFormOpen(true); }}>
            <Plus className="h-4 w-4" /> New test case
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <SearchInput value={search} onChange={setSearch} placeholder="Search test cases..." className="w-full sm:w-64" />
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-32">
          <option value="all">All statuses</option>
          {TEST_STATUSES.map((s) => <option key={s} value={s}>{labelize(s)}</option>)}
        </Select>
        <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="w-36">
          <option value="all">All types</option>
          {TEST_TYPES.map((t) => <option key={t} value={t}>{labelize(t)}</option>)}
        </Select>
        <Select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="w-32">
          <option value="all">All priorities</option>
          {PRIORITIES.map((p) => <option key={p} value={p}>{labelize(p)}</option>)}
        </Select>
        <Select value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)} className="w-44">
          <option value="all">All projects</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<FlaskConical className="h-6 w-6" />}
          title="No test cases found"
          message="No test cases match your filters. Create one to start building coverage."
          action={<Button onClick={() => { setEditing(undefined); setFormOpen(true); }}><Plus className="h-4 w-4" /> New test case</Button>}
        />
      ) : (
        <div className="space-y-2">
          {filtered.map((tc) => {
            const assignee = users.find((u) => u.id === tc.assigneeId);
            const project = projects.find((p) => p.id === tc.projectId);
            const isOpen = expanded === tc.id;
            return (
              <div key={tc.id} className="rounded-lg border border-slate-200 bg-white shadow-sm">
                <div
                  className="flex cursor-pointer flex-wrap items-center gap-3 p-4"
                  onClick={() => setExpanded(isOpen ? null : tc.id)}
                >
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-500">{tc.id}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">{tc.title}</p>
                    <p className="text-[11px] text-slate-500">{project?.name ?? "—"} · {tc.type} · last run {tc.lastExecutedAt ? formatDate(tc.lastExecutedAt) : "never"}</p>
                  </div>
                  <Badge tone={testTypeTone[tc.type]}>{labelize(tc.type)}</Badge>
                  <Badge tone={priorityTone[tc.priority]}>{labelize(tc.priority)}</Badge>
                  <Badge tone={testStatusTone[tc.status]}>{labelize(tc.status)}</Badge>
                  {assignee && <Avatar name={assignee.name} color={assignee.avatarColor} size="xs" />}
                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    {tc.status === "not-run" ? (
                      <Button size="sm" variant="secondary" onClick={() => setExecuting(tc)}>
                        <Play className="h-3 w-3" /> Execute
                      </Button>
                    ) : (
                      <Button size="sm" variant="secondary" onClick={() => setExecuting(tc)}>
                        <Play className="h-3 w-3" /> Re-run
                      </Button>
                    )}
                    <button onClick={() => { setEditing(tc); setFormOpen(true); }} className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-blue-600" aria-label={`Edit ${tc.title}`}>
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button onClick={() => setDeleting(tc)} className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-red-600" aria-label={`Delete ${tc.title}`}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                    {isOpen ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
                  </div>
                </div>

                {isOpen && (
                  <div className="border-t border-slate-100 bg-slate-50/50 p-4">
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                      <div className="space-y-3">
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Description</p>
                          <p className="mt-1 text-xs leading-relaxed text-slate-700">{tc.description || "—"}</p>
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Preconditions</p>
                          <p className="mt-1 text-xs leading-relaxed text-slate-700">{tc.preconditions || "None"}</p>
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Expected result</p>
                          <p className="mt-1 text-xs leading-relaxed text-emerald-700">{tc.expectedResult || "—"}</p>
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Actual result</p>
                          <p className="mt-1 text-xs leading-relaxed text-slate-700">{tc.actualResult || "Not recorded"}</p>
                        </div>
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Test steps</p>
                        <ol className="mt-1.5 space-y-1.5">
                          {tc.steps.map((s, i) => (
                            <li key={i} className="flex gap-2 text-xs text-slate-700">
                              <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-blue-100 text-[9px] font-semibold text-blue-700">{i + 1}</span>
                              {s}
                            </li>
                          ))}
                          {tc.steps.length === 0 && <p className="text-xs text-slate-400">No steps defined</p>}
                        </ol>
                        <div className="mt-3 flex items-center gap-2 rounded-md border border-slate-200 bg-white p-2.5">
                          {assignee && <Avatar name={assignee.name} color={assignee.avatarColor} size="xs" />}
                          <div>
                            <p className="text-[11px] font-medium text-slate-700">{assignee?.name ?? "Unassigned"}</p>
                            <p className="text-[10px] text-slate-400">Assigned QA engineer</p>
                          </div>
                          <Link to="/test-runs" className="ml-auto text-[11px] font-medium text-blue-600 hover:text-blue-700">Add to test run</Link>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <TestCaseForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        initial={editing}
        onSave={(data) => {
          if (editing) updateTestCase(editing.id, data);
          else createTestCase(data);
        }}
      />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(undefined)}
        onConfirm={() => deleting && deleteTestCase(deleting.id)}
        title="Delete test case"
        message={`Delete "${deleting?.title}"? It will also be removed from any test runs. This action cannot be undone.`}
      />
      {executing && (
        <ExecuteTestModal
          open
          onClose={() => setExecuting(undefined)}
          testCase={executing}
        />
      )}
    </div>
  );
}
