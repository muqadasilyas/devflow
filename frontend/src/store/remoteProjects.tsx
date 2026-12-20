import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { fetchWorkspace, projectsApi } from "@/lib/projectsApi";
import { fetchTasks, tasksApi } from "@/lib/tasksApi";
import { fetchTestCases } from "@/lib/testCasesApi";
import { defectsApi, fetchDefects } from "@/lib/defectsApi";
import { fetchNotifications, notificationsApi } from "@/lib/notificationsApi";
import { fetchInvitations, invitationsApi } from "@/lib/invitationsApi";
import type { Defect, Invitation, Notification, Project, Task, TestCase, TestRun, User } from "@/types";import { fetchTestRuns, testRunsApi } from "@/lib/testRunsApi";
export function useRemoteProjects() {
  const myId = useAuth().profile!.id;
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [testCases, setTestCases] = useState<TestCase[]>([]);
  const [testRuns, setTestRuns] = useState<TestRun[]>([]);
  const [defects, setDefects] = useState<Defect[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const [workspace, taskList, caseList, runList, defectList, noteList, inviteList] = await Promise.all([
        fetchWorkspace(myId),
        fetchTasks(),
        fetchTestCases(),
        fetchTestRuns(),
        fetchDefects(),
        fetchNotifications(),
        fetchInvitations(),
      ]);
      setNotifications(noteList);
      setInvitations(inviteList);
      setDefects(defectList);
      setTestRuns(runList);
      setTestCases(caseList);
      setTasks(taskList);
      setProjects(workspace.projects);
      setUsers(workspace.users);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [myId]);

  useEffect(() => {
    reload();
  }, [reload]);
    // Other people's actions create notifications and invitations, so check every 30 seconds.
  useEffect(() => {
    const timer = setInterval(() => {
      fetchNotifications().then(setNotifications).catch(() => undefined);
      fetchInvitations().then(setInvitations).catch(() => undefined);
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  // Run an API call, then fetch fresh data. Shows an error message if it fails.
  const run = useCallback(
    async (action: () => Promise<unknown>) => {
      setError(null);
      try {
        await action();
        await reload();
        return true;
      } catch (e) {
        setError((e as Error).message);
        await reload(); // undo any change already shown on screen
        return false;
      }
    },
    [reload],
  );

  // Show the change at once (for drag and drop), then save it.
  const updateTask = (id: string, patch: Partial<Task>) => {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    setTasks((list) => list.map((t) => (t.id === id ? { ...t, ...patch, projectId: t.projectId } : t)));
    run(() => tasksApi.update(task, patch));
  };

    const updateTestRun = (id: string, patch: Partial<TestRun>) => {
    const testRun = testRuns.find((r) => r.id === id);
    if (!testRun) return;
    setTestRuns((list) => list.map((r) => (r.id === id ? { ...r, ...patch, projectId: r.projectId } : r)));
    run(() => testRunsApi.update(testRun, patch));
  };

    const updateDefect = (id: string, patch: Partial<Defect>) => {
    const defect = defects.find((d) => d.id === id);
    if (!defect) return;
    setDefects((list) => list.map((d) => (d.id === id ? { ...d, ...patch, projectId: d.projectId } : d)));
    run(() => defectsApi.update(defect, patch));
  };

  // Notifications change on screen first, then are saved.
  const markNotificationRead = (id: string) => {
    setNotifications((list) => list.map((n) => (n.id === id ? { ...n, read: true } : n)));
    notificationsApi.markRead(id).catch(() => fetchNotifications().then(setNotifications));
  };
  const markAllNotificationsRead = () => {
    setNotifications((list) => list.map((n) => ({ ...n, read: true })));
    notificationsApi.markAllRead().catch(() => fetchNotifications().then(setNotifications));
  };
  const deleteNotification = (id: string) => {
    setNotifications((list) => list.filter((n) => n.id !== id));
    notificationsApi.remove(id).catch(() => fetchNotifications().then(setNotifications));
  };

  return {
    myId, projects, users, tasks, testCases, testRuns, defects, notifications, invitations, loading, error,
    clearError: () => setError(null),
run, reload, updateTask, updateTestRun, updateDefect,
    markNotificationRead, markAllNotificationsRead, deleteNotification,
    api: projectsApi, invitationsApi,
  };
}
export function ProjectsStatus({
  loading,
  error,
  onClose,
  children,
}: {
  loading: boolean;
  error: string | null;
  onClose: () => void;
  children: React.ReactNode;
}) {
  if (loading) {
    return (
      <div className="bg-page-gradient flex min-h-screen items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-teal-400" />
      </div>
    );
  }

  return (
    <>
      {children}
      {error && (
        <div role="alert" className="fixed bottom-4 right-4 z-[100] flex max-w-sm items-start gap-3 rounded-lg bg-red-600 px-4 py-3 text-sm text-white shadow-lg">
          <span>{error}</span>
          <button onClick={onClose} aria-label="Close">✕</button>
        </div>
      )}
    </>
  );
}