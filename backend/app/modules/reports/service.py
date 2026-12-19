
from datetime import date, datetime

from app.core.firebase import db


PROJECTS_COLLECTION = "projects"
TASKS_COLLECTION = "tasks"
TEST_CASES_COLLECTION = "test_cases"
TEST_RUNS_COLLECTION = "test_runs"
DEFECTS_COLLECTION = "defects"
USERS_COLLECTION = "users"

PASS_STATUSES = {"pass", "passed"}
FAIL_STATUSES = {"fail", "failed"}
BLOCKED_STATUSES = {"blocked"}
NOT_RUN_STATUSES = {"not_run", "not run", "not-run", ""}


class AnalyticsError(Exception):
    def __init__(self, message: str, status_code: int):
        self.message = message
        self.status_code = status_code
        super().__init__(message)


def _to_date(value):
    """Convert a date, datetime, or ISO date string into a date."""

    if isinstance(value, datetime):
        return value.date()

    if isinstance(value, date):
        return value

    if isinstance(value, str):
        try:
            return date.fromisoformat(value[:10])
        except ValueError:
            return None

    return None


def _get_project(project_id: str, current_user: dict):
    document = db.collection(PROJECTS_COLLECTION).document(project_id).get()

    if not document.exists:
        raise AnalyticsError("Project not found", 404)

    project = {"id": document.id, **(document.to_dict() or {})}

    uid = current_user["uid"]

    if (
        uid != project.get("manager_id")
        and uid not in project.get("member_ids", [])
    ):
        raise AnalyticsError("You do not have access to this project", 403)

    return project


def _get_project_documents(collection_name: str, project_id: str):
    documents = db.collection(collection_name).where(
        "project_id", "==", project_id
    ).stream()

    return [
        {"id": document.id, **(document.to_dict() or {})}
        for document in documents
    ]


def _calculate_task_metrics(tasks: list):
    today = date.today()

    total = len(tasks)
    completed = 0
    overdue = 0

    for task in tasks:
        status = str(task.get("status", "")).lower()

        if status == "done":
            completed += 1
            continue

        due_date = _to_date(task.get("due_date"))

        if due_date and due_date < today:
            overdue += 1

    completion_rate = (
        round((completed / total) * 100, 2)
        if total else 0
    )

    return {
        "total": total,
        "completed": completed,
        "overdue": overdue,
        "completion_rate": completion_rate
    }


def _calculate_test_metrics(test_cases: list, test_runs: list):
    passed = 0
    failed = 0
    blocked = 0
    not_run = 0
    executed = 0

    for test_case in test_cases:
        status = str(test_case.get("last_status") or "").strip().lower()

        if status in PASS_STATUSES:
            passed += 1
            executed += 1
        elif status in FAIL_STATUSES:
            failed += 1
            executed += 1
        elif status in BLOCKED_STATUSES:
            blocked += 1
            executed += 1
        elif status in NOT_RUN_STATUSES:
            not_run += 1
        else:
            # Any other non-empty execution status counts as executed.
            executed += 1

    pass_rate = (
        round((passed / executed) * 100, 2)
        if executed else 0
    )

    return {
        "total_test_cases": len(test_cases),
        "executed_test_cases": executed,
        "passed": passed,
        "failed": failed,
        "blocked": blocked,
        "not_run": not_run,
        "pass_rate": pass_rate,
        "total_test_runs": len(test_runs)
    }


def _calculate_defect_metrics(defects: list):
    total = len(defects)
    active = 0
    resolved = 0

    for defect in defects:
        status = str(defect.get("status", "")).lower()

        if status in ("open", "in_progress"):
            active += 1

        if status in ("resolved", "closed"):
            resolved += 1

    resolution_rate = (
        round((resolved / total) * 100, 2)
        if total else 0
    )

    return {
        "total": total,
        "active": active,
        "resolved": resolved,
        "resolution_rate": resolution_rate
    }


def _calculate_member_task_statistics(project: dict, tasks: list):
    member_ids = list(dict.fromkeys(
        project.get("member_ids", []) + [project.get("manager_id")]
    ))

    statistics = []

    for user_id in member_ids:
        if not user_id:
            continue

        user_document = db.collection(USERS_COLLECTION).document(user_id).get()
        user_data = user_document.to_dict() if user_document.exists else {}

        assigned_tasks = [
            task for task in tasks
            if task.get("assignee_id") == user_id
        ]

        completed = sum(
            1 for task in assigned_tasks
            if str(task.get("status", "")).lower() == "done"
        )

        overdue = sum(
            1 for task in assigned_tasks
            if (
                str(task.get("status", "")).lower() != "done"
                and _to_date(task.get("due_date")) is not None
                and _to_date(task.get("due_date")) < date.today()
            )
        )

        statistics.append({
            "user_id": user_id,
            "full_name": user_data.get("full_name"),
            "total_tasks": len(assigned_tasks),
            "completed_tasks": completed,
            "pending_tasks": len(assigned_tasks) - completed,
            "overdue_tasks": overdue
        })

    return statistics


def get_project_analytics(project_id: str, current_user: dict):
    """Generate analytics for a project accessible to the current user."""

    project = _get_project(project_id, current_user)

    tasks = _get_project_documents(TASKS_COLLECTION, project_id)
    test_cases = _get_project_documents(TEST_CASES_COLLECTION, project_id)
    test_runs = _get_project_documents(TEST_RUNS_COLLECTION, project_id)
    defects = _get_project_documents(DEFECTS_COLLECTION, project_id)

    return {
        "project_id": project_id,
        "task_metrics": _calculate_task_metrics(tasks),
        "test_metrics": _calculate_test_metrics(test_cases, test_runs),
        "defect_metrics": _calculate_defect_metrics(defects),
        "member_task_statistics": _calculate_member_task_statistics(
            project, tasks
        )
    }
