
from typing import List, Optional
from pydantic import BaseModel


class TaskMetrics(BaseModel):
    total: int
    completed: intGET /api/analytics/reports?project_id=PROJECT_ID 
    overdue: int
    completion_rate: float


class TestMetrics(BaseModel):
    total_test_cases: int
    executed_test_cases: int
    passed: int
    failed: int
    blocked: int
    not_run: int
    pass_rate: float
    total_test_runs: int


class DefectMetrics(BaseModel):
    total: int
    active: int
    resolved: int
    resolution_rate: float


class MemberTaskStatistics(BaseModel):
    user_id: str
    full_name: Optional[str] = None
    total_tasks: int
    completed_tasks: int
    pending_tasks: int
    overdue_tasks: int


class AnalyticsResponse(BaseModel):
    project_id: str
    task_metrics: TaskMetrics
    test_metrics: TestMetrics
    defect_metrics: DefectMetrics
    member_task_statistics: List[MemberTaskStatistics]
