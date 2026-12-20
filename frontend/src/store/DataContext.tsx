import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { loadAll, persistAll, resetAll, type AppData, type AppSettings } from "@/data/storage";
import { daysAhead } from "@/data/mockData";
import { ProjectsStatus, useRemoteProjects } from "@/store/remoteProjects";
import { tasksApi } from "@/lib/tasksApi";
import { testCasesApi } from "@/lib/testCasesApi";
import { testRunsApi } from "@/lib/testRunsApi";
import { teamApi } from "@/lib/teamApi";
import { defectsApi } from "@/lib/defectsApi";
import type {
  Defect, Notification, Project, Task, TestCase, TestRun, User,Invitation
} from "@/types";

let nextId = 1;
function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${nextId++}`;
}

interface DataContextValue {
  projects: Project[];
  tasks: Task[];
  users: User[];
  testCases: TestCase[];
  testRuns: TestRun[];
  defects: Defect[];
  notifications: Notification[];
  settings: AppSettings;
  currentUserId: string;
  // projects
  createProject: (p: Omit<Project, "id" | "milestones">) => void;
  addProjectMember?: (projectId: string, email: string) => Promise<boolean>;
  updateProject: (id: string, patch: Partial<Project>) => void;
  deleteProject: (id: string) => void;
  // tasks
  createTask: (t: Omit<Task, "id" | "createdAt">) => void;
  updateTask: (id: string, patch: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  // users
   createUser: (u: Omit<User, "id" | "activityStatus" | "joinedDate">) => void;
  updateUser: (id: string, patch: Partial<User>) => void;
  deleteUser: (id: string) => void;
  // test cases
  createTestCase: (tc: Omit<TestCase, "id" | "lastExecutedAt">) => void;
  updateTestCase: (id: string, patch: Partial<TestCase>) => void;
  deleteTestCase: (id: string) => void;
  executeTestCase: (id: string, status: "passed" | "failed" | "blocked", actualResult: string, notes: string) => void;
  // test runs
  createTestRun: (run: Omit<TestRun, "id" | "results">) => void;
  updateTestRun: (id: string, patch: Partial<TestRun>) => void;
  deleteTestRun: (id: string) => void;
  // defects
  createDefect: (d: Omit<Defect, "id" | "reportedAt">, reportNotification?: boolean) => void;
    updateDefect: (id: string, patch: Partial<Defect>) => void;
  deleteDefect: (id: string) => void;
  // notifications
  reloadWorkspace?: () => Promise<void>;
  invitations?: Invitation[];
  acceptInvitation?: (id: string) => void;
  rejectInvitation?: (id: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  deleteNotification: (id: string) => void;
  // settings
  updateSettings: (patch: Partial<AppSettings>) => void;
  resetDemoData: () => void;
}

const DataContext = createContext<DataContextValue | null>(null);

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be used within DataProvider");
  return ctx;
}

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppData>(() => loadAll());
  const remote = useRemoteProjects();
  useEffect(() => {
    persistAll(data);
  }, [data]);

  const value = useMemo<DataContextValue>(() => {
    const addNotification = (n: Omit<Notification, "id" | "createdAt" | "read">) => {
      setData((d) => ({
        ...d,
        notifications: [
          { ...n, id: uid("n"), createdAt: new Date().toISOString().slice(0, 10), read: false },
          ...d.notifications,
        ],
      }));
    };

    return {
      ...data,
      currentUserId: "u-1",

      createProject: (p) => {
        const project: Project = { ...p, id: uid("p"), milestones: [] };
        setData((d) => ({ ...d, projects: [project, ...d.projects] }));
        return project;
      },
      updateProject: (id, patch) =>
        setData((d) => ({ ...d, projects: d.projects.map((p) => (p.id === id ? { ...p, ...patch } : p)) })),
      deleteProject: (id) =>
        setData((d) => ({
          ...d,
          projects: d.projects.filter((p) => p.id !== id),
          tasks: d.tasks.filter((t) => t.projectId !== id),
          testCases: d.testCases.filter((tc) => tc.projectId !== id),
          defects: d.defects.filter((df) => df.projectId !== id),
          testRuns: d.testRuns.filter((r) => r.projectId !== id),
          users: d.users.map((u) => ({ ...u, projectIds: u.projectIds.filter((pid) => pid !== id) })),
        })),

      createTask: (t) => {
        const task: Task = { ...t, id: uid("t"), createdAt: new Date().toISOString().slice(0, 10) };
        setData((d) => ({ ...d, tasks: [task, ...d.tasks] }));
        if (t.assigneeId !== "u-1") {
          const assignee = data.users.find((u) => u.id === t.assigneeId);
          addNotification({
            type: "task-assigned",
            title: "New task assigned",
            message: `You assigned '${t.title}' to ${assignee?.name ?? "a team member"}.`,
            link: "/tasks",
          });
        }
        return task;
      },
      updateTask: (id, patch) =>
        setData((d) => ({ ...d, tasks: d.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) })),
      deleteTask: (id) => setData((d) => ({ ...d, tasks: d.tasks.filter((t) => t.id !== id) })),

      createUser: (u) => {
        const user: User = { ...u, id: uid("u"), activityStatus: "offline", joinedDate: new Date().toISOString().slice(0, 10) };
        setData((d) => ({ ...d, users: [...d.users, user] }));
        return user;
      },
      updateUser: (id, patch) =>
        setData((d) => ({ ...d, users: d.users.map((u) => (u.id === id ? { ...u, ...patch } : u)) })),
      deleteUser: (id) =>
        setData((d) => ({
          ...d,
          users: d.users.filter((u) => u.id !== id),
          projects: d.projects.map((p) => ({ ...p, memberIds: p.memberIds.filter((m) => m !== id), ownerId: p.ownerId === id ? (p.memberIds.find((m) => m !== id) ?? "") : p.ownerId })),
          tasks: d.tasks.filter((t) => t.assigneeId !== id),
        })),

      createTestCase: (tc) => {
        const created: TestCase = { ...tc, id: uid("tc"), lastExecutedAt: null };
        setData((d) => ({ ...d, testCases: [created, ...d.testCases] }));
        return created;
      },
      updateTestCase: (id, patch) =>
        setData((d) => ({ ...d, testCases: d.testCases.map((tc) => (tc.id === id ? { ...tc, ...patch } : tc)) })),
      deleteTestCase: (id) =>
        setData((d) => ({
          ...d,
          testCases: d.testCases.filter((tc) => tc.id !== id),
          testRuns: d.testRuns.map((r) => {
            const { [id]: _removed, ...rest } = r.results;
            return { ...r, testCaseIds: r.testCaseIds.filter((t) => t !== id), results: rest };
          }),
          defects: d.defects.map((df) => (df.testCaseId === id ? { ...df, testCaseId: null } : df)),
        })),
      executeTestCase: (id, status, actualResult, notes) => {
        const today = new Date().toISOString().slice(0, 10);
        setData((d) => ({
          ...d,
          testCases: d.testCases.map((tc) =>
            tc.id === id ? { ...tc, status, actualResult, lastExecutedAt: today } : tc,
          ),
        }));
        const tc = data.testCases.find((t) => t.id === id);
        if (tc) {
          addNotification({
            type: "test-result",
            title: status === "failed" ? "Test failed" : "Test executed",
            message: `${tc.id} '${tc.title}' was marked ${status}.`,
            link: "/test-cases",
          });
        }
        void notes;
      },

      createTestRun: (run) => {
        const created: TestRun = { ...run, id: uid("tr"), results: {} };
        setData((d) => ({ ...d, testRuns: [created, ...d.testRuns] }));
        return created;
      },
      updateTestRun: (id, patch) =>
        setData((d) => ({ ...d, testRuns: d.testRuns.map((r) => (r.id === id ? { ...r, ...patch } : r)) })),
      deleteTestRun: (id) => setData((d) => ({ ...d, testRuns: d.testRuns.filter((r) => r.id !== id) })),

      createDefect: (df, reportNotification = true) => {
        const num = data.defects.length + 1001;
        const defect: Defect = { ...df, id: `DEF-${num}`, reportedAt: new Date().toISOString().slice(0, 10) };
        setData((d) => ({ ...d, defects: [defect, ...d.defects] }));
        if (reportNotification) {
          addNotification({
            type: "defect-reported",
            title: df.severity === "critical" ? "Critical defect reported" : "Defect reported",
            message: `${defect.id} — ${df.title}.`,
            link: "/defects",
          });
        }
        return defect;
      },
      updateDefect: (id, patch) => {
        const before = data.defects.find((df) => df.id === id);
        setData((d) => ({ ...d, defects: d.defects.map((df) => (df.id === id ? { ...df, ...patch } : df)) }));
        if (before && patch.status && patch.status !== before.status) {
          addNotification({
            type: "defect-status",
            title: "Defect status changed",
            message: `${id} — ${before.title} marked as ${patch.status}.`,
            link: "/defects",
          });
        }
      },
      deleteDefect: (id) => setData((d) => ({ ...d, defects: d.defects.filter((df) => df.id !== id) })),

      markNotificationRead: (id) =>
        setData((d) => ({ ...d, notifications: d.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) })),
      markAllNotificationsRead: () =>
        setData((d) => ({ ...d, notifications: d.notifications.map((n) => ({ ...n, read: true })) })),
      deleteNotification: (id) =>
        setData((d) => ({ ...d, notifications: d.notifications.filter((n) => n.id !== id) })),

      updateSettings: (patch) => setData((d) => ({ ...d, settings: { ...d.settings, ...patch } })),

      resetDemoData: () => {
        resetAll();
        window.location.reload();
      },
    };
  }, [data]);

  

  const merged: DataContextValue = {
    ...value,
    currentUserId: remote.myId,
    projects: remote.projects,
    users: remote.users,
        tasks: remote.tasks,
    createTask: (t) => {
      remote.run(() => tasksApi.create(t));
    },
    updateTask: remote.updateTask,
    deleteTask: (id) => {
      remote.run(() => tasksApi.remove(id));
    },
        testCases: remote.testCases,
    createTestCase: (tc) => {
      remote.run(() => testCasesApi.create(tc));
    },
    updateTestCase: (id, patch) => {
      const testCase = remote.testCases.find((t) => t.id === id);
      if (testCase) remote.run(() => testCasesApi.update(testCase, patch));
    },
    deleteTestCase: async (id) => {
      // value.deleteTestCase also removes it from local test runs and defects.
      if (await remote.run(() => testCasesApi.remove(id))) value.deleteTestCase(id);
    },
       executeTestCase: (id, status, actualResult, notes) => {
      remote.run(() => testCasesApi.execute(id, status, actualResult, notes));
    },
    testRuns: remote.testRuns,
    createTestRun: (r) => {
      remote.run(() => testRunsApi.create(r));
    },
    updateTestRun: remote.updateTestRun,
    deleteTestRun: (id) => {
      remote.run(() => testRunsApi.remove(id));
    },
    notifications: remote.notifications,
    markNotificationRead: remote.markNotificationRead,
    markAllNotificationsRead: remote.markAllNotificationsRead,
    deleteNotification: remote.deleteNotification,
    // New people are invited by email. Managers edit title, role and projects.
    reloadWorkspace: remote.reload,
    invitations: remote.invitations,
    acceptInvitation: (id) => {
      remote.run(() => remote.invitationsApi.accept(id));
    },
    rejectInvitation: (id) => {
      remote.run(() => remote.invitationsApi.reject(id));
    },
    createUser: (u) => {
      const projectId = u.projectIds[0];
      if (projectId) remote.run(() => remote.invitationsApi.send(u.email, projectId));
    },
    updateUser: (id, patch) => {
      const owned = new Set(remote.projects.filter((p) => p.ownerId === remote.myId).map((p) => p.id));
      remote.run(() =>
        teamApi.update(id, { ...patch, projectIds: patch.projectIds?.filter((pid) => owned.has(pid)) }),
      );
    },
    deleteUser: (id) => {
      remote.run(() => teamApi.remove(id));
    },
        defects: remote.defects,
    createDefect: (d) => {
      remote.run(() => defectsApi.create(d));
    },
    updateDefect: remote.updateDefect,
    deleteDefect: (id) => {
      remote.run(() => defectsApi.remove(id));
    },
    createProject: (p) => {
      remote.run(() => remote.api.create(p));
    },
    updateProject: (id, patch) => {
      remote.run(() => remote.api.update(id, patch));
    },
    deleteProject: async (id) => {
      if (await remote.run(() => remote.api.remove(id))) value.deleteProject(id);
    },
    addProjectMember: (id, email) => remote.run(() => remote.api.addMember(id, email)),
  };

  return (
    <ProjectsStatus loading={remote.loading} error={remote.error} onClose={remote.clearError}>
      <DataContext.Provider value={merged}>{children}</DataContext.Provider>
    </ProjectsStatus>
  );
}

// Convenience selectors used across pages
export function useTaskHelpers() {
  const { users, projects } = useData();
  const getUser = (id: string) => users.find((u) => u.id === id);
  const getProject = (id: string) => projects.find((p) => p.id === id);
  return { getUser, getProject, daysAhead };
}
