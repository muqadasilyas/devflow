import { api } from "@/lib/api";
import type { TestCase } from "@/types";

type NewTestCase = Omit<TestCase, "id" | "lastExecutedAt">;

interface ApiTestCase {
  id: string;
  title: string;
  description: string;
  preconditions?: string;
  steps: string[];
  expected_result: string;
  actual_result?: string;
  priority: TestCase["priority"];
  type?: TestCase["type"];
  assignee_id?: string | null;
  project_id: string;
  last_status?: string;
  last_executed_at?: string | null;
}

function toTestCase(t: ApiTestCase): TestCase {
  return {
    id: t.id,
    title: t.title,
    description: t.description,
    preconditions: t.preconditions ?? "",
    steps: t.steps,
    expectedResult: t.expected_result,
    actualResult: t.actual_result ?? "",
    priority: t.priority,
    type: t.type ?? "functional",
    assigneeId: t.assignee_id ?? "",
    projectId: t.project_id,
    // The UI's "status" is the execution result (last_status in the API).
    status: (t.last_status ?? "not_run").replace("_", "-") as TestCase["status"],
    lastExecutedAt: t.last_executed_at?.slice(0, 10) ?? null,
  };
}

// Only the fields present in `t` are sent.
const toFields = (t: Partial<NewTestCase>) => ({
  title: t.title,
  description: t.description,
  preconditions: t.preconditions,
  steps: t.steps,
  expected_result: t.expectedResult,
  actual_result: t.actualResult,
  priority: t.priority,
  type: t.type,
  assignee_id: t.assigneeId || undefined,
  last_status: t.status?.replace("-", "_"),
});

export async function fetchTestCases(): Promise<TestCase[]> {
  const res = await api<{ data: ApiTestCase[] }>("/api/test-cases");
  return res.data.map(toTestCase);
}

export const testCasesApi = {
  create: (t: NewTestCase) =>
    api("/api/test-cases", {
      method: "POST",
      body: JSON.stringify({ ...toFields(t), project_id: t.projectId }),
    }),

  update: async (testCase: TestCase, patch: Partial<TestCase>) => {
    if (patch.projectId && patch.projectId !== testCase.projectId) {
      throw new Error("A test case can't be moved to another project.");
    }

    // Send only what changed, so editing text doesn't count as a new execution.
    const changed = Object.fromEntries(
      Object.entries(patch).filter(
        ([key, v]) => JSON.stringify(v) !== JSON.stringify(testCase[key as keyof TestCase]),
      ),
    );
    const body = JSON.stringify(toFields(changed));
    if (body !== "{}") await api(`/api/test-cases/${testCase.id}`, { method: "PATCH", body });
  },

   execute: (id: string, status: string, actualResult: string, notes: string) =>
    api(`/api/test-cases/${id}/executions`, {
      method: "POST",
      body: JSON.stringify({ status, actual_result: actualResult, notes }),
    }),

  remove: (id: string) => api(`/api/test-cases/${id}`, { method: "DELETE" }),
};