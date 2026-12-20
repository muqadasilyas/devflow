export type ProjectStatus = "planning" | "active" | "on-hold" | "completed";
export type Priority = "low" | "medium" | "high" | "critical";
export type TaskStatus = "todo" | "in-progress" | "in-review" | "done";
export type Role = "admin" | "project-manager" | "developer" | "qa-engineer" | "viewer";
export type ActivityStatus = "online" | "away" | "offline";

export type TestType = "functional" | "integration" | "regression" | "ui" | "performance" | "security";
export type TestStatus = "not-run" | "passed" | "failed" | "blocked";
export type DefectStatus = "open" | "in-progress" | "resolved" | "closed";
export type Severity = "critical" | "high" | "medium" | "low";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  title: string;
  avatarColor: string;
  activityStatus: ActivityStatus;
  projectIds: string[];
  joinedDate: string;
}

export interface Project {
  id: string;
  key: string;
  name: string;
  description: string;
  ownerId: string;
  memberIds: string[];
  startDate: string;
  deadline: string;
  status: ProjectStatus;
  priority: Priority;
  budget: number;
  milestones: Milestone[];
}

export interface Milestone {
  id: string;
  title: string;
  dueDate: string;
  done: boolean;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  assigneeId: string;
  priority: Priority;
  dueDate: string;
  projectId: string;
  status: TaskStatus;
  labels: string[];
  createdAt: string;
}

export interface TestCase {
  id: string;
  title: string;
  description: string;
  preconditions: string;
  steps: string[];
  expectedResult: string;
  actualResult: string;
  priority: Priority;
  type: TestType;
  assigneeId: string;
  projectId: string;
  status: TestStatus;
  lastExecutedAt: string | null;
}

export interface TestRun {
  id: string;
  name: string;
  projectId: string;
  executedById: string;
  executionDate: string;
  testCaseIds: string[];
  results: Record<string, TestRunResult>;
  notes: string;
}

export interface TestRunResult {
  status: Exclude<TestStatus, "not-run">;
  actualResult: string;
  notes: string;
  executedAt: string;
}

export interface Defect {
  id: string;
  title: string;
  description: string;
  severity: Severity;
  priority: Priority;
  status: DefectStatus;
  assigneeId: string;
  reporterId: string;
  projectId: string;
  testCaseId: string | null;
  reportedAt: string;
  stepsToReproduce: string;
    testRunId?: string | null;
  autoAssigned?: boolean;
  assignedWhileOverloaded?: boolean;
}

export type NotificationType =
  | "task-assigned"
  | "project-update"
  | "deadline"
  | "test-result"
  | "defect-reported"
  | "defect-status"
  | "reward";

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  link?: string;
}

export interface WorkspaceSettings {
  name: string;
  domain: string;
  description: string;
  timezone: string;
}

export interface ProfileSettings {
  name: string;
  email: string;
  title: string;
}

export interface AppearanceSettings {
  density: "comfortable" | "compact";
  sidebarCollapsed: boolean;
  accentColor: string;
}

export interface NotificationSettings {
  taskAssignments: boolean;
  projectUpdates: boolean;
  deadlines: boolean;
  testResults: boolean;
  defectUpdates: boolean;
  emailDigest: boolean;
}
export interface Invitation {
  id: string;
  email: string;
  projectId: string;
  projectName: string;
  invitedBy: string;
  invitedByName: string;
  status: "pending" | "accepted" | "rejected" | "expired";
  expiresAt: string;
}