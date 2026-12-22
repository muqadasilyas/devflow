import { useMemo, useState } from "react";
import { Mail, Pencil, Trash2, UserPlus, Check, Clock, Circle } from "lucide-react";
import { useData } from "@/store/DataContext";
import { PageHeader, SearchInput, Modal, ConfirmDialog, EmptyState } from "@/components/ui/primitives";
import { Button } from "@/components/ui/Button";
import { Badge, roleTone, taskStatusTone, labelize } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { Field, Input, Select } from "@/components/ui/Input";
import { formatDate } from "@/lib/utils";
import { InvitationsCard } from "@/components/team/InvitationsCard";
import type { User, Role } from "@/types";

const statusIcon = {
  online: <span className="flex h-2 w-2 rounded-full bg-emerald-500" />,
  away: <Clock className="h-2.5 w-2.5 text-amber-500" />,
  offline: <Circle className="h-2.5 w-2.5 text-slate-300" />,
};

const TEAM_ROLES: Role[] = ["project-manager", "developer", "qa-engineer"];

// Adding: invite someone who already has an account to one of your projects.
// Editing: change their title, role and the projects you manage.
function MemberForm({
  open,
  onClose,
  initial,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  initial?: User;
  onSave: (data: Omit<User, "id" | "activityStatus" | "joinedDate">) => void;
}) {
  const { projects, currentUserId } = useData();
  const myProjects = projects.filter((p) => p.ownerId === currentUserId);
  const [form, setForm] = useState(() => ({
    email: initial?.email ?? "",
    role: (initial?.role ?? "developer") as Role,
    title: initial?.title ?? "",
    projectIds: (initial?.projectIds ?? []).filter((id) => myProjects.some((p) => p.id === id)),
    projectId: myProjects[0]?.id ?? "",
  }));

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? "Edit team member" : "Invite team member"}
      width="max-w-lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button
            onClick={() => {
              if (!form.email.trim() || (!initial && !form.projectId)) return;
              onSave({
                name: initial?.name ?? "",
                email: form.email.trim(),
                role: form.role,
                title: form.title.trim(),
                avatarColor: initial?.avatarColor ?? "",
                projectIds: initial ? form.projectIds : [form.projectId],
              });
              onClose();
            }}
          >
            {initial ? "Save changes" : "Send invitation"}
          </Button>
        </>
      }
    >
      {initial ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <p className="text-xs text-slate-500 sm:col-span-2">
            {initial.name} · {initial.email}. Name and email are changed by the person in their own settings.
          </p>
          <Field label="Role">
            <Select value={form.role} onChange={(e) => set("role", e.target.value as Role)}>
              {TEAM_ROLES.map((r) => <option key={r} value={r}>{labelize(r)}</option>)}
            </Select>
          </Field>
          <Field label="Job title">
            <Input value={form.title} maxLength={50} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Frontend Engineer" />
          </Field>
          <Field label="Projects you manage" className="sm:col-span-2" hint="Ctrl/Cmd-click to select multiple">
            <select
              multiple
              value={form.projectIds}
              onChange={(e) => set("projectIds", Array.from(e.target.selectedOptions).map((o) => o.value))}
              className="h-24 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              {myProjects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </Field>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          <Field label="Email" hint="They accept the invitation when they sign in with this email">
            <Input type="email" value={form.email} maxLength={254} onChange={(e) => set("email", e.target.value)} placeholder="alex@example.com" />
          </Field>
          <Field label="Add to project">
            <Select value={form.projectId} onChange={(e) => set("projectId", e.target.value)}>
              {myProjects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          </Field>
        </div>
      )}
    </Modal>
  );
}

export default function TeamPage() {
  const { users, projects, tasks, createUser, updateUser, deleteUser, currentUserId } = useData();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<User | undefined>();
  const [deleting, setDeleting] = useState<User | undefined>();
  const [detail, setDetail] = useState<User | undefined>();

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return users.filter(
      (u) =>
        (u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || u.title.toLowerCase().includes(q)) &&
        (roleFilter === "all" || u.role === roleFilter),
    );
  }, [users, search, roleFilter]);

  const memberProjects = (u: User) => projects.filter((p) => p.memberIds.includes(u.id) || u.projectIds.includes(p.id));
  const memberTasks = (u: User) => tasks.filter((t) => t.assigneeId === u.id);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Team"
        description={`${users.length} member${users.length === 1 ? "" : "s"} in this workspace`}
        actions={
          <Button onClick={() => { setEditing(undefined); setFormOpen(true); }}>
            <UserPlus className="h-4 w-4" /> Invite member
          </Button>
        }
      />
            <InvitationsCard />

      <div className="flex flex-wrap items-center gap-2">
        <SearchInput value={search} onChange={setSearch} placeholder="Search members..." className="w-full sm:w-72" />
        <Select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="w-44">
          <option value="all">All roles</option>
          {TEAM_ROLES.map((r) => <option key={r} value={r}>{labelize(r)}</option>)}
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={<UserPlus className="h-6 w-6" />} title="No members found" message="Try adjusting your search or filters." />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((u) => {
            const t = memberTasks(u);
            const open = t.filter((x) => x.status !== "done").length;
            const pjs = memberProjects(u);
            return (
              <div key={u.id} className="group rounded-lg border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
                <div className="flex items-start gap-3">
                  <div className="relative">
                    <Avatar name={u.name} color={u.avatarColor} size="lg" />
                    <span className={`absolute -bottom-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-white bg-white`}>
                      {statusIcon[u.activityStatus]}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">{u.name}{u.id === currentUserId && <span className="ml-1.5 text-[10px] font-medium text-blue-600">(you)</span>}</p>
                    <p className="truncate text-xs text-slate-500">{u.title}</p>
                    <div className="mt-1 flex items-center gap-1.5">
                      <Badge tone={roleTone[u.role]}>{labelize(u.role)}</Badge>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                    <button onClick={() => { setEditing(u); setFormOpen(true); }} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-blue-600" aria-label={`Edit ${u.name}`}>
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => setDeleting(u)}
                      disabled={u.id === currentUserId}
                      className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-30"
                      aria-label={`Remove ${u.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
                  <Mail className="h-3 w-3 shrink-0" />
                  <span className="truncate">{u.email}</span>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-md bg-slate-50 p-2">
                    <p className="text-sm font-semibold text-slate-900">{pjs.length}</p>
                    <p className="text-[10px] text-slate-500">Projects</p>
                  </div>
                  <div className="rounded-md bg-slate-50 p-2">
                    <p className="text-sm font-semibold text-slate-900">{t.length}</p>
                    <p className="text-[10px] text-slate-500">Tasks</p>
                  </div>
                  <div className="rounded-md bg-slate-50 p-2">
                    <p className="text-sm font-semibold text-slate-900">{open}</p>
                    <p className="text-[10px] text-slate-500">Open</p>
                  </div>
                </div>

                <button onClick={() => setDetail(u)} className="mt-3 w-full rounded-md border border-slate-200 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50">
                  View details
                </button>
              </div>
            );
          })}
        </div>
      )}

      <MemberForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        initial={editing}
        onSave={(data) => {
          if (editing) updateUser(editing.id, data);
          else createUser(data);
        }}
      />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(undefined)}
        onConfirm={() => deleting && deleteUser(deleting.id)}
        title="Remove team member"
        message={`Remove ${deleting?.name} from the projects you manage? Their account and assigned tasks are not deleted.`}
        confirmLabel="Remove"
      />

      {/* Member detail modal */}
      <Modal open={!!detail} onClose={() => setDetail(undefined)} title={detail?.name ?? ""} description={detail ? `${detail.title} · ${labelize(detail.role)}` : ""} width="max-w-md">
        {detail && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Avatar name={detail.name} color={detail.avatarColor} size="lg" />
              <div>
                <p className="text-sm font-medium text-slate-900">{detail.email}</p>
                <p className="text-xs text-slate-500">Joined {formatDate(detail.joinedDate)}</p>
                <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-500">
                  {statusIcon[detail.activityStatus]} {labelize(detail.activityStatus)}
                </div>
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-900">Projects</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {memberProjects(detail).map((p) => (
                  <Badge key={p.id} tone="outline">{p.name}</Badge>
                ))}
                {memberProjects(detail).length === 0 && <p className="text-xs text-slate-400">No projects</p>}
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-900">Open tasks</p>
              <div className="mt-1.5 space-y-1.5">
                {memberTasks(detail).filter((t) => t.status !== "done").slice(0, 5).map((t) => (
                  <div key={t.id} className="flex items-center justify-between rounded-md border border-slate-100 px-2.5 py-1.5">
                    <span className="truncate text-xs text-slate-700">{t.title}</span>
                    <Badge tone={taskStatusTone[t.status]}>{labelize(t.status)}</Badge>
                  </div>
                ))}
                {memberTasks(detail).filter((t) => t.status !== "done").length === 0 && (
                  <p className="flex items-center gap-1 text-xs text-emerald-600"><Check className="h-3 w-3" /> All caught up</p>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
