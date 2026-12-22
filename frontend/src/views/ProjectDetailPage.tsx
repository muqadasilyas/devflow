import { useState } from "react";
import { Link, useParams, Navigate } from "react-router-dom";
import {
  ArrowLeft, CalendarDays, Target, Trophy,
  CircleDot, GitBranch, Plus, Check,
} from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { useData } from "@/store/DataContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Badge, projectStatusTone, priorityTone, taskStatusTone, labelize } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { ProgressBar, PageHeader } from "@/components/ui/primitives";
import { Modal } from "@/components/ui/primitives";
import { Field, Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { formatDate, dueLabel, percent } from "@/lib/utils";
import { ActivityCard } from "@/components/projects/ActivityCard";
import type { TaskStatus, User } from "@/types";

const taskColumns: TaskStatus[] = ["todo", "in-progress", "in-review", "done"];

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { projects, tasks, users, testCases, defects, updateProject, addProjectMember } = useData();
  const [memberEmail, setMemberEmail] = useState("");
  const project = projects.find((p) => p.id === id);
  const [milestoneModal, setMilestoneModal] = useState(false);
  const [milestoneTitle, setMilestoneTitle] = useState("");
  const [milestoneDate, setMilestoneDate] = useState("");

  if (!project) return <Navigate to="/projects" replace />;

  const projectTasks = tasks.filter((t) => t.projectId === project.id);
  const done = projectTasks.filter((t) => t.status === "done").length;
  const projectTests = testCases.filter((tc) => tc.projectId === project.id);
  const projectDefects = defects.filter((d) => d.projectId === project.id);
  const openDefects = projectDefects.filter((d) => d.status === "open" || d.status === "in-progress").length;
  const passed = projectTests.filter((tc) => tc.status === "passed").length;
  const executed = projectTests.filter((tc) => tc.status !== "not-run").length;
  const owner = users.find((u) => u.id === project.ownerId);
  const members = project.memberIds.map((mid) => users.find((u) => u.id === mid)).filter(Boolean) as User[];

  const statusData = taskColumns.map((s) => ({
    name: labelize(s),
    value: projectTasks.filter((t) => t.status === s).length,
    color: { todo: "#6f7598", "in-progress": "#ff3d9a", "in-review": "#22d3ee", done: "#2fdc98" }[s],
  })).filter((d) => d.value > 0);

  return (
    <div className="space-y-5">
      <Link to="/projects" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-blue-600">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to projects
      </Link>

      <PageHeader
        title={project.name}
        description={project.description}
        actions={
          <div className="flex items-center gap-2">
            <Badge tone={projectStatusTone[project.status]}>{labelize(project.status)}</Badge>
            <Badge tone={priorityTone[project.priority]}>{labelize(project.priority)} priority</Badge>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "Progress", value: `${percent(done, projectTasks.length)}%`, icon: <Target className="h-4 w-4" />, sub: `${done} of ${projectTasks.length} tasks done` },
          { label: "Deadline", value: dueLabel(project.deadline), icon: <CalendarDays className="h-4 w-4" />, sub: formatDate(project.deadline) },
          { label: "QA pass rate", value: executed ? `${percent(passed, executed)}%` : "—", icon: <Trophy className="h-4 w-4" />, sub: `${passed}/${executed} executed tests passed` },
          { label: "Open defects", value: openDefects, icon: <CircleDot className="h-4 w-4" />, sub: `${projectDefects.length} total` },
        ].map((s) => (
          <Card key={s.label} className="p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <span className="rounded-md bg-slate-100 p-1.5 text-slate-500">{s.icon}</span>
              {s.label}
            </div>
            <p className="mt-2 text-xl font-semibold text-slate-900">{s.value}</p>
            <p className="mt-0.5 text-[11px] text-slate-400">{s.sub}</p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Project team</CardTitle>
            <CardDescription>{members.length} member{members.length === 1 ? "" : "s"}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {owner && (
              <div className="flex items-center gap-3 rounded-lg bg-blue-50/50 p-2.5">
                <Avatar name={owner.name} color={owner.avatarColor} size="md" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-slate-900">{owner.name}</p>
                  <p className="text-[11px] text-blue-600">Project owner · {owner.title}</p>
                </div>
              </div>
            )}
            {members.filter((m) => m.id !== project.ownerId).map((m) => (
              <div key={m.id} className="flex items-center gap-3 p-2">
                <Avatar name={m.name} color={m.avatarColor} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-slate-900">{m.name}</p>
                                    <p className="text-[11px] text-slate-500">{labelize(m.role)}</p>
                </div>
              </div>
            ))}
            <form
              className="flex gap-2 pt-2"
              onSubmit={async (e) => {
                e.preventDefault();
                if (await addProjectMember?.(project.id, memberEmail.trim())) setMemberEmail("");
              }}
            >
              <input
                type="email"
                required
                value={memberEmail}
                onChange={(e) => setMemberEmail(e.target.value)}
                placeholder="Add member by email"
                className="min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              />
              <button type="submit" className="rounded-md bg-blue-600 px-3 text-xs font-medium text-ink-950">
                Add
              </button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Task status breakdown</CardTitle>
            <CardDescription>Across {projectTasks.length} tasks</CardDescription>
          </CardHeader>
          <CardContent>
            {statusData.length > 0 ? (
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={40} outerRadius={65} paddingAngle={2}>
                      {statusData.map((d, i) => <Cell key={i} fill={d.color} />)}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12, border: "1px solid rgb(var(--glass-edge) / 0.12)", background: "rgb(var(--surface) / 0.92)", color: "rgb(var(--slate-900))", backdropFilter: "blur(12px)" }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="py-8 text-center text-xs text-slate-400">No tasks yet</p>
            )}
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {taskColumns.map((s) => {
                const count = projectTasks.filter((t) => t.status === s).length;
                return (
                  <div key={s} className="flex items-center justify-between rounded-md border border-slate-100 px-2.5 py-1.5">
                    <span className="text-[11px] text-slate-600">{labelize(s)}</span>
                    <span className="text-xs font-semibold text-slate-900">{count}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Milestones</CardTitle>
              <CardDescription>{project.milestones.filter((m) => m.done).length} of {project.milestones.length} complete</CardDescription>
            </div>
            <Button size="sm" variant="secondary" onClick={() => setMilestoneModal(true)}>
              <Plus className="h-3.5 w-3.5" /> Add
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {project.milestones.map((m) => (
              <button
                key={m.id}
                onClick={() => updateProject(project.id, {
                  milestones: project.milestones.map((mm) => (mm.id === m.id ? { ...mm, done: !mm.done } : mm)),
                })}
                className="flex w-full items-center gap-2.5 rounded-lg border border-slate-100 p-2.5 text-left hover:border-blue-200"
              >
                <span className={`flex h-4 w-4 items-center justify-center rounded-full border ${m.done ? "border-emerald-500 bg-emerald-500" : "border-slate-300"}`}>
                  {m.done && <Check className="h-2.5 w-2.5 text-white" />}
                </span>
                <span className={`min-w-0 flex-1 truncate text-xs ${m.done ? "text-slate-400 line-through" : "text-slate-800"}`}>{m.title}</span>
                <span className="text-[10px] text-slate-400">{formatDate(m.dueDate)}</span>
              </button>
            ))}
            {project.milestones.length === 0 && <p className="py-4 text-center text-xs text-slate-400">No milestones yet</p>}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Project tasks</CardTitle>
              <CardDescription>{projectTasks.length} tasks on this project</CardDescription>
            </div>
            <Link to="/tasks" className="text-xs font-medium text-blue-600 hover:text-blue-700">Open board</Link>
          </CardHeader>
          <CardContent className="space-y-1.5">
            {projectTasks.slice(0, 6).map((t) => {
              const assignee = users.find((u) => u.id === t.assigneeId);
              return (
                <div key={t.id} className="flex items-center gap-3 rounded-lg border border-slate-100 p-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-slate-900">{t.title}</p>
                    <p className="text-[11px] text-slate-500">Due {formatDate(t.dueDate)}</p>
                  </div>
                  {assignee && <Avatar name={assignee.name} color={assignee.avatarColor} size="xs" />}
                  <Badge tone={taskStatusTone[t.status]}>{labelize(t.status)}</Badge>
                </div>
              );
            })}
            {projectTasks.length === 0 && <p className="py-4 text-center text-xs text-slate-400">No tasks yet</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Project QA snapshot</CardTitle>
            <CardDescription>Test cases and defects for this project</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="mb-3">
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>Overall progress</span>
                <span className="font-medium">{percent(done, projectTasks.length)}%</span>
              </div>
              <ProgressBar value={percent(done, projectTasks.length)} className="mt-1" />
            </div>
            <div className="space-y-1.5">
              {projectDefects.slice(0, 5).map((d) => (
                <div key={d.id} className="flex items-center gap-3 rounded-lg border border-slate-100 p-2.5">
                  <span className="rounded bg-red-50 p-1.5 text-red-500"><GitBranch className="h-3 w-3" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-slate-900">{d.id} · {d.title}</p>
                    <p className="text-[11px] text-slate-500">Reported {formatDate(d.reportedAt)}</p>
                  </div>
                  <Badge tone={priorityTone[d.priority]}>{labelize(d.severity)}</Badge>
                </div>
              ))}
              {projectDefects.length === 0 && <p className="py-4 text-center text-xs text-slate-400">No defects reported</p>}
              <Link to="/defects" className="flex items-center justify-center gap-1 pt-1 text-xs font-medium text-blue-600 hover:text-blue-700">
                View all defects
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
      <ActivityCard projectId={project.id} />
      <Modal
        open={milestoneModal}
        onClose={() => setMilestoneModal(false)}
        title="Add milestone"
        width="max-w-md"
        footer={
          <>
            <Button variant="outline" onClick={() => setMilestoneModal(false)}>Cancel</Button>
            <Button
              onClick={() => {
                if (!milestoneTitle.trim() || !milestoneDate) return;
                updateProject(project.id, {
                  milestones: [...project.milestones, { id: `m-${Date.now()}`, title: milestoneTitle.trim(), dueDate: milestoneDate, done: false }],
                });
                setMilestoneTitle("");
                setMilestoneDate("");
                setMilestoneModal(false);
              }}
            >
              Add milestone
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Milestone title">
            <Input value={milestoneTitle} maxLength={100} onChange={(e) => setMilestoneTitle(e.target.value)} placeholder="e.g. Beta release" />
          </Field>
          <Field label="Target date">
            <Input type="date" value={milestoneDate} onChange={(e) => setMilestoneDate(e.target.value)} />
          </Field>
        </div>
      </Modal>
    </div>
  );
}
