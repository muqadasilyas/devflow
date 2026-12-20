import { seedDefects, seedNotifications, seedProjects, seedTasks, seedTestCases, seedTestRuns, seedUsers } from "./mockData";
import type { Defect, Notification, Project, Task, TestCase, TestRun, User, WorkspaceSettings, ProfileSettings, AppearanceSettings, NotificationSettings } from "@/types";

const PREFIX = "devflow:";
const KEYS = {
  projects: "projects",
  tasks: "tasks",
  users: "users",
  testCases: "testCases",
  testRuns: "testRuns",
  defects: "defects",
  notifications: "notifications",
  settings: "settings",
} as const;

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function save<T>(key: string, value: T): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // storage unavailable (private mode / quota) — app still works in memory
  }
}

export const defaultSettings = {
  workspace: {
    name: "DevFlow Workspace",
    domain: "devflow.io",
    description: "Software project management and QA for the platform engineering group.",
    timezone: "UTC+01:00 — Berlin",
  } as WorkspaceSettings,
  profile: {
    name: "Sarah Mitchell",
    email: "sarah.mitchell@devflow.io",
    title: "Engineering Director",
  } as ProfileSettings,
  appearance: {
    density: "comfortable",
    sidebarCollapsed: false,
    accentColor: "#ff3d9a",
  } as AppearanceSettings,
  notifications: {
    taskAssignments: true,
    projectUpdates: true,
    deadlines: true,
    testResults: true,
    defectUpdates: true,
    emailDigest: false,
  } as NotificationSettings,
};

export type AppSettings = typeof defaultSettings;

export interface AppData {
  projects: Project[];
  tasks: Task[];
  users: User[];
  testCases: TestCase[];
  testRuns: TestRun[];
  defects: Defect[];
  notifications: Notification[];
  settings: AppSettings;
}

export function loadAll(): AppData {
  const settings = load<AppSettings>("settings", defaultSettings);
  return {
    projects: load("projects", seedProjects),
    tasks: load("tasks", seedTasks),
    users: load("users", seedUsers),
    testCases: load("testCases", seedTestCases),
    testRuns: load("testRuns", seedTestRuns),
    defects: load("defects", seedDefects),
    notifications: load("notifications", seedNotifications),
    settings: {
      workspace: { ...defaultSettings.workspace, ...settings.workspace },
      profile: { ...defaultSettings.profile, ...settings.profile },
      appearance: { ...defaultSettings.appearance, ...settings.appearance },
      notifications: { ...defaultSettings.notifications, ...settings.notifications },
    },
  };
}

export function persistAll(data: AppData): void {
  save(KEYS.projects, data.projects);
  save(KEYS.tasks, data.tasks);
  save(KEYS.users, data.users);
  save(KEYS.testCases, data.testCases);
  save(KEYS.testRuns, data.testRuns);
  save(KEYS.defects, data.defects);
  save(KEYS.notifications, data.notifications);
  save("settings", data.settings);
}

export function resetAll(): void {
  Object.values(KEYS).forEach((k) => localStorage.removeItem(PREFIX + k));
  localStorage.removeItem(PREFIX + "settings");
}
