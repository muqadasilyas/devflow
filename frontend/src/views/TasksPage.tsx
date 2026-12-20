import { useMemo, useState } from "react";
import { Plus, LayoutGrid, List } from "lucide-react";
import { useData } from "@/store/DataContext";
import { PageHeader, SearchInput, EmptyState } from "@/components/ui/primitives";
import { Select } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Badge, priorityTone, labelize } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { TaskForm } from "@/components/tasks/TaskForm";
import { TaskCard } from "@/components/tasks/TaskCard";
import { ConfirmDialog } from "@/components/ui/primitives";
import { formatDate, dueLabel } from "@/lib/utils";
import { PRIORITIES, TASK_STATUSES } from "@/components/ui/statMeta";
import { cn } from "@/lib/utils";
import type { Task, TaskStatus } from "@/types";

const COLUMN_TONES: Record<TaskStatus, { header: string; dot: string }> = {
  todo: { header: "bg-slate-100 text-slate-600", dot: "bg-slate-400" },
  "in-progress": { header: "bg-amber-50 text-amber-700", dot: "bg-amber-500" },
  "in-review": { header: "bg-cyan-50 text-cyan-700", dot: "bg-cyan-500" },
  done: { header: "bg-emerald-50 text-emerald-700", dot: "bg-emerald-500" },
};

export default function TasksPage() {
  const { tasks, users, projects, createTask, updateTask, deleteTask, currentUserId } = useData();
  const [view, setView] = useState<"kanban" | "table">("kanban");
  const [search, setSearch] = useState("");
  const [projectFilter, setProjectFilter] = useState("all");
  const [assigneeFilter, setAssigneeFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Task | undefined>();
  const [deleting, setDeleting] = useState<Task | undefined>();
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<TaskStatus | null>(null);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return tasks.filter(
      (t) =>
        (t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q)) &&
        (projectFilter === "all" || t.projectId === projectFilter) &&
        (assigneeFilter === "all" || t.assigneeId === assigneeFilter) &&
        (priorityFilter === "all" || t.priority === priorityFilter),
    );
  }, [tasks, search, projectFilter, assigneeFilter, priorityFilter]);

  const handleDrop = (status: TaskStatus) => {
    if (dragId) updateTask(dragId, { status });
    setDragId(null);
    setDragOverCol(null);
  };

  const getUser = (id: string) => users.find((u) => u.id === id);

  return (
    <div className="space-y-5">
      <PageHeader
        title="My Tasks"
        description={`${tasks.filter((t) => t.assigneeId === currentUserId).length} assigned to you · ${tasks.length} total`}
        actions={
          <Button onClick={() => { setEditing(undefined); setFormOpen(true); }}>
            <Plus className="h-4 w-4" /> New task
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <SearchInput value={search} onChange={setSearch} placeholder="Search tasks..." className="w-full sm:w-64" />
        <Select value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)} className="w-44">
          <option value="all">All projects</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </Select>
        <Select value={assigneeFilter} onChange={(e) => setAssigneeFilter(e.target.value)} className="w-40">
          <option value="all">All assignees</option>
          <option value={currentUserId}>Assigned to me</option>
          {users.filter((u) => u.role !== "viewer").map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </Select>
        <Select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="w-36">
          <option value="all">All priorities</option>
          {PRIORITIES.map((p) => <option key={p} value={p}>{labelize(p)}</option>)}
        </Select>
        <div className="ml-auto flex rounded-md border border-slate-200 p-0.5">
          <button onClick={() => setView("kanban")} className={cn("flex items-center gap-1.5 rounded p-1.5 px-2 text-xs font-medium", view === "kanban" ? "bg-slate-100 text-slate-900" : "text-slate-400")} aria-label="Kanban view">
            <LayoutGrid className="h-3.5 w-3.5" /> Board
          </button>
          <button onClick={() => setView("table")} className={cn("flex items-center gap-1.5 rounded p-1.5 px-2 text-xs font-medium", view === "table" ? "bg-slate-100 text-slate-900" : "text-slate-400")} aria-label="Table view">
            <List className="h-3.5 w-3.5" /> Table
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<List className="h-6 w-6" />}
          title="No tasks found"
          message="No tasks match your current search and filters. Create a new task or clear the filters."
          action={<Button onClick={() => { setEditing(undefined); setFormOpen(true); }}><Plus className="h-4 w-4" /> New task</Button>}
        />
      ) : view === "kanban" ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {TASK_STATUSES.map((status) => {
            const columnTasks = filtered.filter((t) => t.status === status);
            return (
              <div
                key={status}
                onDragOver={(e) => { e.preventDefault(); setDragOverCol(status); }}
                onDragLeave={() => setDragOverCol((c) => (c === status ? null : c))}
                onDrop={() => handleDrop(status)}
                className={cn(
                  "flex flex-col rounded-lg bg-slate-100/70 p-2 transition-colors",
                  dragOverCol === status && "bg-blue-50 ring-1 ring-blue-300",
                )}
              >
                <div className={cn("mb-2 flex items-center gap-2 rounded-md px-2.5 py-1.5", COLUMN_TONES[status].header)}>
                  <span className={cn("h-1.5 w-1.5 rounded-full", COLUMN_TONES[status].dot)} />
                  <span className="text-xs font-semibold">{labelize(status)}</span>
                  <span className="ml-auto text-[11px] font-medium opacity-70">{columnTasks.length}</span>
                </div>
                <div className="flex-1 space-y-2 overflow-y-auto" style={{ maxHeight: "60vh" }}>
                  {columnTasks.map((t) => (
                    <TaskCard key={t.id} task={t} onDragStart={() => setDragId(t.id)} />
                  ))}
                  {columnTasks.length === 0 && (
                    <div className="rounded-lg border border-dashed border-slate-200 py-6 text-center text-[11px] text-slate-400">
                      Drop tasks here
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="px-4 py-2.5 font-medium">Task</th>
                <th className="px-4 py-2.5 font-medium">Project</th>
                <th className="px-4 py-2.5 font-medium">Assignee</th>
                <th className="px-4 py-2.5 font-medium">Due</th>
                <th className="px-4 py-2.5 font-medium">Priority</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((t) => {
                const assignee = getUser(t.assigneeId);
                const project = projects.find((p) => p.id === t.projectId);
                return (
                  <tr key={t.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                    <td className="max-w-xs px-4 py-2.5">
                      <p className="truncate font-medium text-slate-900">{t.title}</p>
                      {t.labels.length > 0 && (
                        <p className="text-[10px] text-slate-400">{t.labels.join(" · ")}</p>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-600">{project?.key ?? "—"}</td>
                    <td className="px-4 py-2.5">
                      {assignee ? (
                        <div className="flex items-center gap-2">
                          <Avatar name={assignee.name} color={assignee.avatarColor} size="xs" />
                          <span className="text-xs text-slate-600">{assignee.name}</span>
                        </div>
                      ) : "—"}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="text-xs text-slate-600">{formatDate(t.dueDate)}</span>
                      <p className="text-[10px] text-slate-400">{dueLabel(t.dueDate)}</p>
                    </td>
                    <td className="px-4 py-2.5"><Badge tone={priorityTone[t.priority]}>{labelize(t.priority)}</Badge></td>
                    <td className="px-4 py-2.5">
                      <Select
                        value={t.status}
                        onChange={(e) => updateTask(t.id, { status: e.target.value as TaskStatus })}
                        className="h-7 w-32 text-xs"
                      >
                        {TASK_STATUSES.map((s) => <option key={s} value={s}>{labelize(s)}</option>)}
                      </Select>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex justify-end gap-1">
                        <button onClick={() => { setEditing(t); setFormOpen(true); }} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-blue-600" aria-label={`Edit ${t.title}`}>
                          <List className="hidden" />
                          <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" /></svg>
                        </button>
                        <button onClick={() => setDeleting(t)} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-red-600" aria-label={`Delete ${t.title}`}>
                          <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" /></svg>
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

      <TaskForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        initial={editing}
        onSave={(data) => {
          if (editing) updateTask(editing.id, data);
          else createTask(data);
        }}
      />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(undefined)}
        onConfirm={() => deleting && deleteTask(deleting.id)}
        title="Delete task"
        message={`Delete "${deleting?.title}"? This action cannot be undone.`}
      />
    </div>
  );
}
