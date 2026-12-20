import { api } from "@/lib/api";

export interface ProjectReport {
  project_id: string;
  task_metrics: { total: number; completed: number; overdue: number; completion_rate: number };
  test_metrics: { executed_test_cases: number; passed: number; failed: number; blocked: number; not_run: number; pass_rate: number };
  defect_metrics: { total: number; active: number; resolved: number; resolution_rate: number };
}

// One report per project. A project whose report can't be loaded is left out.
export async function fetchReports(projectIds: string[]): Promise<Record<string, ProjectReport>> {
  const results = await Promise.all(
    projectIds.map((id) =>
      api<{ data: ProjectReport }>(`/api/analytics/reports?project_id=${id}`)
        .then((res) => [id, res.data] as const)
        .catch(() => null),
    ),
  );

  return Object.fromEntries(results.filter((r): r is readonly [string, ProjectReport] => r !== null));
}