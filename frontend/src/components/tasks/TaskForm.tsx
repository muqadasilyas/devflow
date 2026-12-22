import { useEffect, useState } from "react";
import { useData } from "@/store/DataContext";
import { Modal, Field, Input, Textarea, Select } from "@/components/ui";
import { Button } from "@/components/ui/Button";
import { PRIORITIES, TASK_STATUSES } from "@/components/ui/statMeta";
import { labelize } from "@/components/ui/Badge";
import { daysAhead } from "@/data/mockData";
import type { Task, TaskStatus, Priority } from "@/types";

export function TaskForm({
  open,
  onClose,
  initial,
  defaultProjectId,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  initial?: Task;
  defaultProjectId?: string;
  onSave: (data: Omit<Task, "id" | "createdAt">) => void;
}) {
  const { users, projects, currentUserId } = useData();
  const [form, setForm] = useState(() => ({
    title: initial?.title ?? "",
    description: initial?.description ?? "",
    assigneeId: initial?.assigneeId ?? currentUserId,
    priority: (initial?.priority ?? "medium") as Priority,
    dueDate: initial?.dueDate ?? daysAhead(7),
    projectId: initial?.projectId ?? defaultProjectId ?? projects[0]?.id ?? "",
    status: (initial?.status ?? "todo") as TaskStatus,
    labels: (initial?.labels ?? []).join(", "),
  }));

  useEffect(() => {
    if (open) {
      setForm({
        title: initial?.title ?? "",
        description: initial?.description ?? "",
        assigneeId: initial?.assigneeId ?? currentUserId,
        priority: (initial?.priority ?? "medium") as Priority,
        dueDate: initial?.dueDate ?? daysAhead(7),
        projectId: initial?.projectId ?? defaultProjectId ?? projects[0]?.id ?? "",
        status: (initial?.status ?? "todo") as TaskStatus,
        labels: (initial?.labels ?? []).join(", "),
      });
    }
  }, [open, initial, defaultProjectId, currentUserId, projects]);
  const [formError, setFormError] = useState("");
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? "Edit task" : "Create task"}
      width="max-w-xl"
      footer={
        <>
         {formError && <p role="alert" className="mr-auto self-center text-xs text-red-600">{formError}</p>}
<Button variant="outline" onClick={() => { setFormError(""); onClose(); }}>Cancel</Button>
          <Button
            onClick={() => {
          if (!form.title.trim() || !form.description.trim() || !form.projectId) return setFormError("Enter a title, description and project.");
              onSave({
                title: form.title.trim(),
                description: form.description,
                assigneeId: form.assigneeId,
                priority: form.priority,
                dueDate: form.dueDate,
                projectId: form.projectId,
                status: form.status,
                labels: form.labels.split(",").map((l) => l.trim()).filter(Boolean),
              });
              onClose();
            }}
          >
            {initial ? "Save changes" : "Create task"}
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Task title" className="sm:col-span-2">
          <Input value={form.title} maxLength={100} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Implement login screen" />
        </Field>
        <Field label="Description" className="sm:col-span-2">
          <Textarea rows={3} value={form.description} maxLength={460} onChange={(e) => set("description", e.target.value)} placeholder="Details, acceptance criteria..." />
        </Field>
        <Field label="Project">
                    <Select
            value={form.projectId}
            onChange={(e) => setForm((f) => ({ ...f, projectId: e.target.value, assigneeId: currentUserId }))}
          >
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
        </Field>
        <Field label="Assignee">
          <Select value={form.assigneeId} onChange={(e) => set("assigneeId", e.target.value)}>
            {users.filter((u) => projects.find((p) => p.id === form.projectId)?.memberIds.includes(u.id)).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </Select>
        </Field>
        <Field label="Status">
          <Select value={form.status} onChange={(e) => set("status", e.target.value as TaskStatus)}>
            {TASK_STATUSES.map((s) => <option key={s} value={s}>{labelize(s)}</option>)}
          </Select>
        </Field>
        <Field label="Priority">
          <Select value={form.priority} onChange={(e) => set("priority", e.target.value as Priority)}>
            {PRIORITIES.map((p) => <option key={p} value={p}>{labelize(p)}</option>)}
          </Select>
        </Field>
        <Field label="Due date">
          <Input type="date" value={form.dueDate} onChange={(e) => set("dueDate", e.target.value)} />
        </Field>
        <Field label="Labels" hint="Comma separated, e.g. frontend, auth">
          <Input value={form.labels} maxLength={100} onChange={(e) => set("labels", e.target.value)} placeholder="frontend, auth" />
        </Field>
      </div>
    </Modal>
  );
}