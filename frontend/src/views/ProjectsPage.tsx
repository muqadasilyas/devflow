import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FolderKanban, Pencil, Trash2, Plus, LayoutGrid, List } from "lucide-react";
import { useData } from "@/store/DataContext";
import { PageHeader, SearchInput, Modal, ConfirmDialog, EmptyState, ProgressBar } from "@/components/ui/primitives";
import { Button } from "@/components/ui/Button";
import { Badge, projectStatusTone, priorityTone, labelize } from "@/components/ui/Badge";
import { Avatar, AvatarStack } from "@/components/ui/Avatar";
import { Field, Input, Textarea, Select } from "@/components/ui/Input";
import { formatDate, percent } from "@/lib/utils";
import { PRIORITIES } from "@/components/ui/statMeta";
import type { Project, ProjectStatus, Priority, User } from "@/types";

const STATUSES: ProjectStatus[] = ["planning", "active", "on-hold", "completed"];

function ProjectForm({
  open,
  onClose,
  initial,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  initial?: Project;
  onSave: (data: Omit<Project, "id" | "milestones">) => void;
}) {
  const { users } = useData();
  const managers = users.filter((u) => u.role === "admin" || u.role === "project-manager");
  const [form, setForm] = useState(() => ({
    name: initial?.name ?? "",
    key: initial?.key ?? "",
    description: initial?.description ?? "",
    ownerId: initial?.ownerId ?? managers[0]?.id ?? "",
    startDate: initial?.startDate ?? new Date().toISOString().slice(0, 10),
    deadline: initial?.deadline ?? "",
    status: initial?.status ?? "planning",
    priority: initial?.priority ?? "medium",
    budget: initial?.budget ?? 0,
    memberIds: initial?.memberIds ?? [],
  }));
  const [formError, setFormError] = useState("");
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? "Edit project" : "Create project"}
      description={initial ? initial.name : "Set up a new project workspace"}
      width="max-w-xl"
      footer={
        <>
        {formError && <p role="alert" className="mr-auto self-center text-xs text-red-600">{formError}</p>}
<Button variant="outline" onClick={() => { setFormError(""); onClose(); }}>Cancel</Button>
          <Button
            onClick={() => {
        if (!form.name.trim() || !form.description.trim() || !form.deadline) return setFormError("Enter a project name, description and deadline.");
        if (form.startDate && form.deadline < form.startDate) return setFormError("Deadline cannot be before the start date.");
              onSave({
                name: form.name.trim(),
                key: (form.key || form.name.slice(0, 3)).toUpperCase(),
                description: form.description,
                ownerId: form.ownerId,
                startDate: form.startDate,
                deadline: form.deadline,
                status: form.status as ProjectStatus,
                priority: form.priority as Priority,
                budget: Number(form.budget) || 0,
                memberIds: form.memberIds,
              });
              onClose();
            }}
          >
            {initial ? "Save changes" : "Create project"}
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Project name" className="sm:col-span-2">
          <Input value={form.name} maxLength={70} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Checkout Revamp" />
        </Field>
        <Field label="Key" hint="Short identifier used across the app">
          <Input value={form.key} onChange={(e) => set("key", e.target.value.toUpperCase())} maxLength={5} placeholder="CHK" />
        </Field>
        {initial && (
        <Field label="Owner">
          <Select value={form.ownerId} onChange={(e) => set("ownerId", e.target.value)}>
            {managers.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </Select>
        </Field>
        )}
        <Field label="Start date">
          <Input type="date" value={form.startDate} onChange={(e) => set("startDate", e.target.value)} />
        </Field>
        <Field label="Deadline">
          <Input type="date" value={form.deadline} onChange={(e) => set("deadline", e.target.value)} />
        </Field>
        <Field label="Status">
          <Select value={form.status} onChange={(e) => set("status", e.target.value as ProjectStatus)}>
            {STATUSES.map((s) => <option key={s} value={s}>{labelize(s)}</option>)}
          </Select>
        </Field>
        <Field label="Priority">
          <Select value={form.priority} onChange={(e) => set("priority", e.target.value as Priority)}>
            {PRIORITIES.map((p) => <option key={p} value={p}>{labelize(p)}</option>)}
          </Select>
        </Field>
        <Field label="Budget (USD)">
          <Input type="number" min={0} value={form.budget} onChange={(e) => set("budget", Number(e.target.value))} />
        </Field>
        <Field label="Team members" className="sm:col-span-2" hint="Ctrl/Cmd-click to select multiple">
          <select
            multiple
            value={form.memberIds}
            onChange={(e) => set("memberIds", Array.from(e.target.selectedOptions).map((o) => o.value))}
            className="h-28 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            {users.map((u) => <option key={u.id} value={u.id}>{u.name} — {labelize(u.role)}</option>)}
          </select>
        </Field>
        <Field label="Description" className="sm:col-span-2">
          <Textarea rows={3} value={form.description} maxLength={320} onChange={(e) => set("description", e.target.value)} placeholder="What is this project about?" />
        </Field>
      </div>
    </Modal>
  );
}

export default function ProjectsPage() {
  const { projects, tasks, users, createProject, updateProject, deleteProject } = useData();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [view, setView] = useState<"grid" | "table">("grid");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Project | undefined>();
  const [deleting, setDeleting] = useState<Project | undefined>();

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return projects.filter(
      (p) =>
        (p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)) &&
        (statusFilter === "all" || p.status === statusFilter) &&
        (priorityFilter === "all" || p.priority === priorityFilter),
    );
  }, [projects, search, statusFilter, priorityFilter]);

  const getUser = (id: string) => users.find((u) => u.id === id);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Projects"
        description={`${projects.length} project${projects.length === 1 ? "" : "s"} in this workspace`}
        actions={
          <Button onClick={() => { setEditing(undefined); setFormOpen(true); }}>
            <Plus className="h-4 w-4" /> New project
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <SearchInput value={search} onChange={setSearch} placeholder="Search projects..." className="w-full sm:w-72" />
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-36">
          <option value="all">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{labelize(s)}</option>)}
        </Select>
        <Select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="w-36">
          <option value="all">All priorities</option>
          {PRIORITIES.map((p) => <option key={p} value={p}>{labelize(p)}</option>)}
        </Select>
        <div className="ml-auto flex rounded-md border border-slate-200 p-0.5">
          <button onClick={() => setView("grid")} className={`rounded p-1.5 ${view === "grid" ? "bg-slate-100 text-slate-900" : "text-slate-400"}`} aria-label="Card view">
            <LayoutGrid className="h-4 w-4" />
          </button>
          <button onClick={() => setView("table")} className={`rounded p-1.5 ${view === "table" ? "bg-slate-100 text-slate-900" : "text-slate-400"}`} aria-label="Table view">
            <List className="h-4 w-4" />
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-6 w-6" />}
          title="No projects found"
          message="Try adjusting your search or filters, or create a new project to get started."
          action={<Button onClick={() => { setEditing(undefined); setFormOpen(true); }}><Plus className="h-4 w-4" /> New project</Button>}
        />
      ) : view === "grid" ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((p) => {
            const pt = tasks.filter((t) => t.projectId === p.id);
            const done = pt.filter((t) => t.status === "done").length;
            const members = p.memberIds.map(getUser).filter(Boolean) as typeof users;
            return (
              <div key={p.id} className="group flex flex-col rounded-lg border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
                <div className="flex items-start justify-between gap-2">
                  <Link to={`/projects/${p.id}`} className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900 group-hover:text-blue-600">{p.name}</p>
                    <p className="text-[11px] text-slate-400">{p.key}</p>
                  </Link>
                  <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                    <button onClick={() => { setEditing(p); setFormOpen(true); }} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-blue-600" aria-label={`Edit ${p.name}`}>
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button onClick={() => setDeleting(p)} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-red-600" aria-label={`Delete ${p.name}`}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <p className="mt-2 line-clamp-2 min-h-[2.5rem] text-xs leading-relaxed text-slate-500">{p.description}</p>
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <Badge tone={projectStatusTone[p.status]}>{labelize(p.status)}</Badge>
                  <Badge tone={priorityTone[p.priority]}>{labelize(p.priority)} priority</Badge>
                </div>
                <div className="mt-3">
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>Progress</span>
                    <span className="font-medium">{percent(done, pt.length)}%</span>
                  </div>
                  <ProgressBar value={percent(done, pt.length)} className="mt-1" />
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <AvatarStack members={members} />
                  <span className="text-[11px] text-slate-400">Due {formatDate(p.deadline)}</span>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="px-4 py-2.5 font-medium">Project</th>
                <th className="px-4 py-2.5 font-medium">Owner</th>
                <th className="px-4 py-2.5 font-medium">Team</th>
                <th className="px-4 py-2.5 font-medium">Deadline</th>
                <th className="px-4 py-2.5 font-medium">Progress</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 font-medium">Priority</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const pt = tasks.filter((t) => t.projectId === p.id);
                const done = pt.filter((t) => t.status === "done").length;
                const members = p.memberIds.map(getUser).filter(Boolean) as User[];
                const owner = getUser(p.ownerId);
                return (
                  <tr key={p.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                    <td className="px-4 py-2.5">
                      <Link to={`/projects/${p.id}`} className="font-medium text-slate-900 hover:text-blue-600">{p.name}</Link>
                      <p className="text-[11px] text-slate-400">{p.key}</p>
                    </td>
                    <td className="px-4 py-2.5">
                      {owner ? (
                        <div className="flex items-center gap-2">
                          <Avatar name={owner.name} color={owner.avatarColor} size="xs" />
                          <span className="text-xs text-slate-600">{owner.name}</span>
                        </div>
                      ) : "—"}
                    </td>
                    <td className="px-4 py-2.5"><AvatarStack members={members} /></td>
                    <td className="px-4 py-2.5 text-xs text-slate-600">{formatDate(p.deadline)}</td>
                    <td className="px-4 py-2.5"><ProgressBar value={percent(done, pt.length)} className="w-24" /></td>
                    <td className="px-4 py-2.5"><Badge tone={projectStatusTone[p.status]}>{labelize(p.status)}</Badge></td>
                    <td className="px-4 py-2.5"><Badge tone={priorityTone[p.priority]}>{labelize(p.priority)}</Badge></td>
                    <td className="px-4 py-2.5">
                      <div className="flex justify-end gap-1">
                        <button onClick={() => { setEditing(p); setFormOpen(true); }} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-blue-600" aria-label={`Edit ${p.name}`}>
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button onClick={() => setDeleting(p)} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-red-600" aria-label={`Delete ${p.name}`}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ProjectForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        initial={editing}
        onSave={(data) => {
          if (editing) updateProject(editing.id, data);
          else createProject(data);
        }}
      />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(undefined)}
        onConfirm={() => deleting && deleteProject(deleting.id)}
        title="Delete project"
        message={`Delete "${deleting?.name}"? This also removes its tasks, test cases, test runs and defects. This action cannot be undone.`}
      />
    </div>
  );
}
