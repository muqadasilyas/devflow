from app.modules.defects.workload import Workload


def test_finished_work_is_not_counted():
    workload = Workload()
    workload.add_task({"status": "done", "priority": "high"}, "2026-12-26")
    workload.add_defect({"status": "closed", "severity": "critical"})

    assert workload.score == 0


def test_overdue_task_adds_penalty():
    workload = Workload()
    workload.add_task({"priority": "low", "due_date": "2026-01-01"}, "2026-12-26")

    assert workload.to_dict()["score"] == 1 + Workload.OVERDUE_PENALTY
    assert workload.to_dict()["overdue_tasks"] == 1