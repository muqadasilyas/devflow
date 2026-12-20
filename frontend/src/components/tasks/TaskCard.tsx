import { useState } from "react";
import { MoveHorizontal as MoreHorizontal, Pencil, Trash2, CalendarClock, CircleCheck as CheckCircle2 } from "lucide-react";
import { useData } from "@/store/DataContext";
import { Avatar } from "@/components/ui/Avatar";
import { Badge, priorityTone, labelize } from "@/components/ui/Badge";
import { dueLabel } from "@/lib/utils";
import { TaskForm } from "./TaskForm";
import { ConfirmDialog } from "@/components/ui/primitives";
import type { Task } from "@/types";

export function TaskCard({ task, onDragStart }: { task: Task; onDragStart?: (e: React.DragEvent) => void }) {
  const { users, projects, updateTask, deleteTask } = useData();
  const [menuOpen, setMenuOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const assignee = users.find((u) => u.id === task.assigneeId);
  const project = projects.find((p) => p.id === task.projectId);
  const overdue = task.status !== "done" && task.dueDate < new Date().toISOString().slice(0, 10);

  return (
    <>
      <div
        draggable
        onDragStart={onDragStart}
        className="group cursor-grab rounded-lg border border-slate-200 bg-white p-3 shadow-sm transition-shadow hover:shadow-md active:cursor-grabbing"
      >
        <div className="flex items-start justify-between gap-2">
          <p className="text-xs font-medium leading-snug text-slate-900">{task.title}</p>
          <div className="relative">
            <button
              onClick={(e) => { e.stopPropagation(); setMenuOpen((o) => !o); }}
              className="rounded p-0.5 text-slate-300 opacity-0 hover:bg-slate-100 hover:text-slate-600 group-hover:opacity-100"
              aria-label="Task actions"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 top-5 z-40 w-32 rounded-md border border-slate-200 bg-white py-1 shadow-lg">
                  <button onClick={() => { setMenuOpen(false); setEditOpen(true); }} className="flex w-full items-center gap-2 px-2.5 py-1.5 text-xs text-slate-700 hover:bg-slate-50">
                    <Pencil className="h-3 w-3 text-slate-400" /> Edit
                  </button>
                  <button onClick={() => { setMenuOpen(false); setDeleteOpen(true); }} className="flex w-full items-center gap-2 px-2.5 py-1.5 text-xs text-slate-700 hover:bg-slate-50">
                    <Trash2 className="h-3 w-3 text-slate-400" /> Delete
                  </button>
                  {task.status !== "done" && (
                    <button onClick={() => { setMenuOpen(false); updateTask(task.id, { status: "done" }); }} className="flex w-full items-center gap-2 px-2.5 py-1.5 text-xs text-slate-700 hover:bg-slate-50">
                      <CheckCircle2 className="h-3 w-3 text-slate-400" /> Mark done
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {task.labels.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {task.labels.map((l) => (
              <span key={l} className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">{l}</span>
            ))}
          </div>
        )}

        <div className="mt-3 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Badge tone={priorityTone[task.priority]}>{labelize(task.priority)}</Badge>
          </div>
          {assignee && <Avatar name={assignee.name} color={assignee.avatarColor} size="xs" />}
        </div>

        <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2">
          <span className="text-[10px] text-slate-400">{project?.key ?? "—"}</span>
          <span className={`flex items-center gap-1 text-[10px] ${overdue ? "font-medium text-red-600" : "text-slate-400"}`}>
            <CalendarClock className="h-3 w-3" /> {dueLabel(task.dueDate)}
          </span>
        </div>
      </div>

      <TaskForm
        open={editOpen}
        onClose={() => setEditOpen(false)}
        initial={task}
        onSave={(data) => updateTask(task.id, data)}
      />
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => deleteTask(task.id)}
        title="Delete task"
        message={`Delete "${task.title}"? This action cannot be undone.`}
      />
    </>
  );
}
