import { useEffect, useMemo, useState } from "react";
import { Plus, Bug, Pencil, Trash2, ChevronDown, ChevronUp, Trophy, Gauge } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import {
  fetchLeaderboard,
  fetchWorkload,
  type LeaderboardEntry,
  type WorkloadEntry,
} from "@/lib/defectsApi";
import { useData } from "@/store/DataContext";
import { PageHeader, SearchInput, Modal, ConfirmDialog, EmptyState } from "@/components/ui/primitives";
import { Button } from "@/components/ui/Button";
import { Badge, labelize, priorityTone, severityTone, defectStatusTone } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { Field, Input, Textarea, Select } from "@/components/ui/Input";
import { formatDate } from "@/lib/utils";
import { PRIORITIES, SEVERITIES, DEFECT_STATUSES } from "@/components/ui/statMeta";
import type { Defect, DefectStatus, Severity, Priority } from "@/types";

function DefectForm({
  open,
  onClose,
  initial,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  initial?: Defect;
  onSave: (data: Omit<Defect, "id" | "reportedAt">) => void;
}) {
  const { users, projects, testCases, currentUserId } = useData();
  const [form, setForm] = useState(() => ({
    title: initial?.title ?? "",
    description: initial?.description ?? "",
    severity: (initial?.severity ?? "medium") as Severity,
    priority: (initial?.priority ?? "medium") as Priority,
    status: (initial?.status ?? "open") as DefectStatus,
    assigneeId: initial?.assigneeId ?? "",
    reporterId: initial?.reporterId ?? currentUserId,
    projectId: initial?.projectId ?? projects[0]?.id ?? "",
    testCaseId: initial?.testCaseId ?? "",
    stepsToReproduce: initial?.stepsToReproduce ?? "",
  }));
const [formError, setFormError] = useState("");
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const projectCases = testCases.filter((tc) => tc.projectId === form.projectId);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? "Edit defect" : "Report defect"}
      width="max-w-xl"
      footer={
        <>
          {formError && <p role="alert" className="mr-auto self-center text-xs text-red-600">{formError}</p>}
<Button variant="outline" onClick={() => { setFormError(""); onClose(); }}>Cancel</Button>
          <Button
            onClick={() => {
        if (!form.title.trim() || !form.projectId) return setFormError("Enter a title and choose a project.");
              onSave({
                title: form.title.trim(),
                description: form.description,
                severity: form.severity,
                priority: form.priority,
                status: form.status,
                assigneeId: form.assigneeId, // empty = the least busy developer
                reporterId: form.reporterId,
                projectId: form.projectId,
                testCaseId: form.testCaseId || null,
                stepsToReproduce: form.stepsToReproduce,
              });
              onClose();
            }}
          >
            {initial ? "Save changes" : "Report defect"}
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Defect title" className="sm:col-span-2">
          <Input value={form.title} maxLength={120} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Daily transfer limit not enforced" />
        </Field>
        <Field label="Description" className="sm:col-span-2">
          <Textarea rows={3} value={form.description} maxLength={1000} onChange={(e) => set("description", e.target.value)} placeholder="What goes wrong and when..." />
        </Field>
        <Field label="Steps to reproduce" className="sm:col-span-2" hint="One step per line">
          <Textarea rows={3} value={form.stepsToReproduce} maxLength={2000} onChange={(e) => set("stepsToReproduce", e.target.value)} placeholder={"1. Open transfers\n2. Enter 6,000\n3. Confirm"} />
        </Field>
        <Field label="Project">
                    <Select
            value={form.projectId}
            disabled={!!initial}
            onChange={(e) => setForm((f) => ({ ...f, projectId: e.target.value, testCaseId: "", assigneeId: "" }))}
          >
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
        </Field>
        <Field label="Related test case" hint="Optional">
          <Select value={form.testCaseId ?? ""} onChange={(e) => set("testCaseId", e.target.value)}>
            <option value="">None</option>
            {projectCases.map((tc) => <option key={tc.id} value={tc.id}>{tc.id} — {tc.title}</option>)}
          </Select>
        </Field>
        <Field label="Severity">
          <Select value={form.severity} onChange={(e) => set("severity", e.target.value as Severity)}>
            {SEVERITIES.map((s) => <option key={s} value={s}>{labelize(s)}</option>)}
          </Select>
        </Field>
        <Field label="Priority">
          <Select value={form.priority} onChange={(e) => set("priority", e.target.value as Priority)}>
            {PRIORITIES.map((p) => <option key={p} value={p}>{labelize(p)}</option>)}
          </Select>
        </Field>
                {initial && (
          <Field label="Status">
            <Select value={form.status} onChange={(e) => set("status", e.target.value as DefectStatus)}>
              {DEFECT_STATUSES.map((s) => <option key={s} value={s}>{labelize(s)}</option>)}
            </Select>
          </Field>
        )}
        <Field label="Assignee" hint="Automatic picks the developer with the lowest workload">
          <Select value={form.assigneeId} onChange={(e) => set("assigneeId", e.target.value)}>
            <option value="">Automatic (least busy developer)</option>
            {users
              .filter((u) => u.role === "developer" && projects.find((p) => p.id === form.projectId)?.memberIds.includes(u.id))
              .map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </Select>
        </Field>
      </div>
    </Modal>
  );
}

export default function DefectsPage() {
  const { defects, users, projects, testCases, createDefect, updateDefect, deleteDefect } = useData();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [projectFilter, setProjectFilter] = useState("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Defect | undefined>();
  const [deleting, setDeleting] = useState<Defect | undefined>();
  const [expanded, setExpanded] = useState<string | null>(null);
    const isDeveloper = useAuth().role === "developer";

  // Workload and reward points for the project being viewed.
  const insightProject = projectFilter !== "all" ? projectFilter : projects[0]?.id;
  const [workload, setWorkload] = useState<WorkloadEntry[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  useEffect(() => {
    if (!insightProject) return;
    let cancelled = false;
    Promise.all([fetchWorkload(insightProject), fetchLeaderboard(insightProject)])
      .then(([w, l]) => {
        if (!cancelled) {
          setWorkload(w);
          setLeaderboard(l);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [insightProject, defects]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return defects
      .filter(
        (d) =>
          (d.title.toLowerCase().includes(q) || d.id.toLowerCase().includes(q) || d.description.toLowerCase().includes(q)) &&
          (statusFilter === "all" || d.status === statusFilter) &&
          (severityFilter === "all" || d.severity === severityFilter) &&
          (projectFilter === "all" || d.projectId === projectFilter),
      )
      .sort((a, b) => b.reportedAt.localeCompare(a.reportedAt));
  }, [defects, search, statusFilter, severityFilter, projectFilter]);

  const openCount = defects.filter((d) => d.status === "open" || d.status === "in-progress").length;

  return (
    <div className="space-y-5">
            <PageHeader
        title="Defects"
        description={`${defects.length} defect${defects.length === 1 ? "" : "s"} tracked · ${openCount} active`}
        actions={
          !isDeveloper && (
            <Button onClick={() => { setEditing(undefined); setFormOpen(true); }}>
              <Plus className="h-4 w-4" /> Report defect
            </Button>
          )
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <p className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <Gauge className="h-4 w-4 text-slate-400" /> Developer workload
            <span className="font-normal text-slate-400">· {projects.find((p) => p.id === insightProject)?.name ?? "—"}</span>
          </p>
          <div className="mt-3 space-y-2.5">
            {workload.map((w) => (
              <div key={w.user_id}>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-slate-700">{w.full_name}</span>
                  <span className={w.overloaded ? "font-semibold text-red-600" : "text-slate-500"}>
                    {w.score} pts{w.overloaded ? " · at full capacity" : ""} · {w.open_tasks} tasks, {w.open_defects} defects
                  </span>
                </div>
                <div className="mt-1 h-1.5 rounded-full bg-slate-100">
                  <div
                    className={`h-1.5 rounded-full ${w.overloaded ? "bg-red-500" : "bg-emerald-500"}`}
                    style={{ width: `${Math.min(100, (w.score / 15) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
            {workload.length === 0 && <p className="text-xs text-slate-400">No developers on this project yet.</p>}
          </div>
          <p className="mt-3 text-[10px] text-slate-400">New defects go to the developer with the lowest score.</p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <p className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <Trophy className="h-4 w-4 text-amber-500" /> Reward points
          </p>
          <div className="mt-3 space-y-2">
            {leaderboard.map((l, i) => (
              <div key={l.user_id} className="flex items-center justify-between text-xs">
                <span className="text-slate-700">{i + 1}. {l.full_name}</span>
                <span className="font-semibold text-amber-600">{l.points} pts</span>
              </div>
            ))}
            {leaderboard.length === 0 && <p className="text-xs text-slate-400">No points yet. Fixing bugs earns them.</p>}
          </div>
          <p className="mt-3 text-[10px] text-slate-400">
            +5 for taking a bug while at full capacity, plus points for each fix (more when busy, and for fast fixes).
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <SearchInput value={search} onChange={setSearch} placeholder="Search defects..." className="w-full sm:w-64" />
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-36">
          <option value="all">All statuses</option>
          {DEFECT_STATUSES.map((s) => <option key={s} value={s}>{labelize(s)}</option>)}
        </Select>
        <Select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)} className="w-36">
          <option value="all">All severities</option>
          {SEVERITIES.map((s) => <option key={s} value={s}>{labelize(s)}</option>)}
        </Select>
        <Select value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)} className="w-44">
          <option value="all">All projects</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Bug className="h-6 w-6" />}
          title="No defects found"
          message={defects.length === 0 ? "Nothing has been reported yet — great sign, or quiet testers." : "No defects match your filters."}
          action={
                        defects.length === 0 && !isDeveloper ? (
              <Button onClick={() => { setEditing(undefined); setFormOpen(true); }}><Plus className="h-4 w-4" /> Report defect</Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-2">
          {filtered.map((defect) => {
            const assignee = users.find((u) => u.id === defect.assigneeId);
            const reporter = users.find((u) => u.id === defect.reporterId);
            const project = projects.find((p) => p.id === defect.projectId);
            const testCase = testCases.find((tc) => tc.id === defect.testCaseId);
            const isOpen = expanded === defect.id;
            return (
              <div key={defect.id} className="rounded-lg border border-slate-200 bg-white shadow-sm">
                <div
                  className="flex cursor-pointer flex-wrap items-center gap-3 p-4"
                  onClick={() => setExpanded(isOpen ? null : defect.id)}
                >
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-500">DEF-{defect.id.slice(0, 5).toUpperCase()}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">{defect.title}</p>
                    <p className="text-[11px] text-slate-500">
                      {project?.name ?? "—"} · reported {formatDate(defect.reportedAt)} by {reporter?.name ?? "—"}
                    </p>
                  </div>
                  <Badge tone={severityTone[defect.severity]}>{labelize(defect.severity)}</Badge>
                  <Badge tone={priorityTone[defect.priority]}>{labelize(defect.priority)}</Badge>
                  <Badge tone={defectStatusTone[defect.status]}>{labelize(defect.status)}</Badge>
                  {assignee && <Avatar name={assignee.name} color={assignee.avatarColor} size="xs" />}
                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <button onClick={() => { setEditing(defect); setFormOpen(true); }} className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-blue-600" aria-label={`Edit ${defect.title}`}>
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button onClick={() => setDeleting(defect)} className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-red-600" aria-label={`Delete ${defect.title}`}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                    {isOpen ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
                  </div>
                </div>

                {isOpen && (
                  <div className="grid grid-cols-1 gap-4 border-t border-slate-100 bg-slate-50/50 p-4 lg:grid-cols-2">
                    <div className="space-y-3">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Description</p>
                        <p className="mt-1 text-xs leading-relaxed text-slate-700">{defect.description || "—"}</p>
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Steps to reproduce</p>
                        <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-slate-700">{defect.stepsToReproduce || "Not documented"}</p>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <div className="rounded-md border border-slate-200 bg-white p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Update status</p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {DEFECT_STATUSES.map((s) => (
                            <Button
                              key={s}
                              size="sm"
                              variant={defect.status === s ? "primary" : "secondary"}
                              onClick={() => updateDefect(defect.id, { status: s })}
                            >
                              {labelize(s)}
                            </Button>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 rounded-md border border-slate-200 bg-white p-2.5">
                        {assignee && <Avatar name={assignee.name} color={assignee.avatarColor} size="xs" />}
                        <div>
                          <p className="text-[11px] font-medium text-slate-700">{assignee?.name ?? "Unassigned"}</p>
                          <p className="text-[10px] text-slate-400">
                            {defect.autoAssigned ? "Assigned automatically (least busy)" : "Assigned to fix"}
                            {defect.assignedWhileOverloaded ? " · took it while at full capacity" : ""}
                          </p>
                        </div>
                      </div>
                      {testCase && (
                        <p className="text-[11px] text-slate-500">
                          Found in test case <span className="font-mono text-[10px] text-slate-400">{testCase.id}</span> — {testCase.title}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <DefectForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        initial={editing}
        onSave={(data) => {
          if (editing) updateDefect(editing.id, data);
          else createDefect(data, true);
        }}
      />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(undefined)}
        onConfirm={() => deleting && deleteDefect(deleting.id)}
        title="Delete defect"
        message={`Delete "${deleting?.title}"? This action cannot be undone.`}
      />
    </div>
  );
}
