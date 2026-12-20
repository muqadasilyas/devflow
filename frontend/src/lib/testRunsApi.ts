import { api } from "@/lib/api";
import type { TestRun, TestRunResult } from "@/types";

interface ApiResult {
  status: TestRunResult["status"];
  actual_result?: string;
  notes?: string;
  executed_at?: string;
}

interface ApiRun {
  id: string;
  name: string;
  project_id: string;
  executed_by_id: string;
  execution_date: string;
  test_case_ids: string[];
  notes?: string;
  results?: Record<string, ApiResult>;
}

function toRun(r: ApiRun): TestRun {
  return {
    id: r.id,
    name: r.name,
    projectId: r.project_id,
    executedById: r.executed_by_id,
    executionDate: r.execution_date,
    testCaseIds: r.test_case_ids,
    notes: r.notes ?? "",
    results: Object.fromEntries(
      Object.entries(r.results ?? {}).map(([caseId, res]) => [
        caseId,
        {
          status: res.status,
          actualResult: res.actual_result ?? "",
          notes: res.notes ?? "",
          executedAt: (res.executed_at ?? "").slice(0, 10),
        },
      ]),
    ),
  };
}

export async function fetchTestRuns(): Promise<TestRun[]> {
  const res = await api<{ data: ApiRun[] }>("/api/test-runs");
  return res.data.map(toRun);
}

export const testRunsApi = {
  create: (r: Omit<TestRun, "id" | "results">) =>
    api("/api/test-runs", {
      method: "POST",
      body: JSON.stringify({
        name: r.name,
        project_id: r.projectId,
        execution_date: r.executionDate || undefined,
        test_case_ids: r.testCaseIds,
        notes: r.notes,
      }),
    }),

  // Run details go in one request. Each changed result is saved on its own.
  update: async (run: TestRun, patch: Partial<TestRun>) => {
    const changed = <K extends keyof TestRun>(key: K) =>
      patch[key] !== undefined && JSON.stringify(patch[key]) !== JSON.stringify(run[key])
        ? patch[key]
        : undefined;

    const details = JSON.stringify({
      name: changed("name"),
      execution_date: changed("executionDate") || undefined,
      test_case_ids: changed("testCaseIds"),
      notes: changed("notes"),
    });

    if (details !== "{}") {
      await api(`/api/test-runs/${run.id}`, { method: "PATCH", body: details });
    }

    for (const [caseId, result] of Object.entries(patch.results ?? {})) {
      const before = run.results[caseId];
      if (
        before?.status === result.status &&
        before.actualResult === result.actualResult &&
        before.notes === result.notes
      ) {
        continue;
      }

      await api(`/api/test-runs/${run.id}/results/${caseId}`, {
        method: "PUT",
        body: JSON.stringify({
          status: result.status,
          actual_result: result.actualResult,
          notes: result.notes,
        }),
      });
    }
  },

  remove: (id: string) => api(`/api/test-runs/${id}`, { method: "DELETE" }),
};