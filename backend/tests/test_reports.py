
import pytest
from datetime import date, timedelta

from app.modules.reports import service as reports_service
from tests.fake_firestore import FakeFirestore


@pytest.fixture
def fake_db(monkeypatch):
    today = date.today()

    db = FakeFirestore(
        projects={
            "project-1": {
                "manager_id": "user-1",
                "member_ids": ["user-1", "user-2"]
            }
        },
        users={
            "user-1": {"full_name": "Rasib"},
            "user-2": {"full_name": "Member Two"}
        },
        tasks={
            "task-1": {
                "project_id": "project-1",
                "assignee_id": "user-1",
                "status": "done",
                "due_date": (today - timedelta(days=2)).isoformat()
            },
            "task-2": {
                "project_id": "project-1",
                "assignee_id": "user-2",
                "status": "in_progress",
                "due_date": (today - timedelta(days=1)).isoformat()
            },
            "task-3": {
                "project_id": "project-1",
                "assignee_id": "user-2",
                "status": "todo",
                "due_date": (today + timedelta(days=5)).isoformat()
            }
        },
        test_cases={
            "case-1": {
                "project_id": "project-1",
                "last_status": "passed"
            },
            "case-2": {
                "project_id": "project-1",
                "last_status": "failed"
            },
            "case-3": {
                "project_id": "project-1",
                "last_status": "not_run"
            }
        },
        test_runs={
            "run-1": {"project_id": "project-1"},
            "run-2": {"project_id": "project-1"}
        },
        defects={
            "defect-1": {
                "project_id": "project-1",
                "status": "open"
            },
            "defect-2": {
                "project_id": "project-1",
                "status": "resolved"
            },
            "defect-3": {
                "project_id": "project-1",
                "status": "closed"
            }
        }
    )

    monkeypatch.setattr(reports_service, "db", db)
    return db


def test_get_project_analytics_success(fake_db):
    result = reports_service.get_project_analytics(
        "project-1",
        {"uid": "user-1"}
    )

    assert result["project_id"] == "project-1"

    assert result["task_metrics"] == {
        "total": 3,
        "completed": 1,
        "overdue": 1,
        "completion_rate": 33.33
    }

    assert result["test_metrics"] == {
        "total_test_cases": 3,
        "executed_test_cases": 2,
        "passed": 1,
        "failed": 1,
        "blocked": 0,
        "not_run": 1,
        "pass_rate": 50.0,
        "total_test_runs": 2
    }

    assert result["defect_metrics"] == {
        "total": 3,
        "active": 1,
        "resolved": 2,
        "resolution_rate": 66.67
    }


def test_member_task_statistics(fake_db):
    result = reports_service.get_project_analytics(
        "project-1",
        {"uid": "user-1"}
    )

    members = {
        member["user_id"]: member
        for member in result["member_task_statistics"]
    }

    assert members["user-1"]["full_name"] == "Rasib"
    assert members["user-1"]["completed_tasks"] == 1

    assert members["user-2"]["total_tasks"] == 2
    assert members["user-2"]["pending_tasks"] == 2
    assert members["user-2"]["overdue_tasks"] == 1


def test_project_not_found(fake_db):
    with pytest.raises(reports_service.AnalyticsError) as error:
        reports_service.get_project_analytics(
            "missing-project",
            {"uid": "user-1"}
        )

    assert error.value.status_code == 404


def test_project_access_denied(fake_db):
    with pytest.raises(reports_service.AnalyticsError) as error:
        reports_service.get_project_analytics(
            "project-1",
            {"uid": "unauthorized-user"}
        )

    assert error.value.status_code == 403


def test_empty_project_metrics(monkeypatch):
    db = FakeFirestore(
        projects={
            "empty-project": {
                "manager_id": "user-1",
                "member_ids": ["user-1"]
            }
        },
        users={
            "user-1": {"full_name": "Rasib"}
        },
        tasks={},
        test_cases={},
        test_runs={},
        defects={}
    )

    monkeypatch.setattr(reports_service, "db", db)

    result = reports_service.get_project_analytics(
        "empty-project",
        {"uid": "user-1"}
    )

    assert result["task_metrics"]["completion_rate"] == 0
    assert result["test_metrics"]["pass_rate"] == 0
    assert result["defect_metrics"]["resolution_rate"] == 0

    assert result["task_metrics"]["total"] == 0
    assert result["test_metrics"]["total_test_cases"] == 0
    assert result["defect_metrics"]["total"] == 0
