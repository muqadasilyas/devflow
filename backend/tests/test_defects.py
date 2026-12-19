from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.middleware.auth import get_current_user
from app.modules.defects import service
from tests.fake_firestore import FakeFirestore

client = TestClient(app)

MANAGER = {"uid": "m1", "role": "project_manager"}
QA = {"uid": "q1", "role": "qa_engineer"}
DEV1 = {"uid": "d1", "role": "developer"}
DEV2 = {"uid": "d2", "role": "developer"}


def acting_as(user):
    app.dependency_overrides[get_current_user] = lambda: user


@pytest.fixture
def fake_db(monkeypatch):
    fake = FakeFirestore(
        users={
            "m1": {"full_name": "Maya", "role": "project_manager"},
            "q1": {"full_name": "Quinn", "role": "qa_engineer"},
            "d1": {"full_name": "Dan", "role": "developer"},
            "d2": {"full_name": "Dee", "role": "developer"},
            "o1": {"full_name": "Outsider", "role": "developer"},
        },
        projects={
            "p1": {"manager_id": "m1", "member_ids": ["m1", "q1", "d1", "d2"]},
            "p2": {"manager_id": "o1", "member_ids": ["o1"]},
        },
        # d2 is busy: 4 critical tasks = 16 points, over the limit of 15
        tasks={
            **{f"t{i}": {"project_id": "p1", "assignee_id": "d2", "status": "in_progress",
                         "priority": "critical", "due_date": "2099-01-01"} for i in range(4)},
            "t9": {"project_id": "p1", "assignee_id": "d1", "status": "to_do",
                   "priority": "low", "due_date": "2099-01-01"},
            "done": {"project_id": "p1", "assignee_id": "d1", "status": "done", "priority": "critical"},
        },
        test_cases={"c1": {"project_id": "p1"}, "cx": {"project_id": "p2"}},
    )
    monkeypatch.setattr(service, "db", fake)
    acting_as(QA)
    yield fake
    app.dependency_overrides.pop(get_current_user, None)


def report(**overrides):
    body = {"title": "Login crashes", "project_id": "p1", "severity": "high", **overrides}
    return client.post("/api/defects", json=body)


def points(fake, user_id):
    return sum(
        e.to_dict()["points"]
        for e in fake.collection("reward_points").where("user_id", "==", user_id).stream()
    )


def test_workload_counts_open_work_by_weight(fake_db):
    data = {w["user_id"]: w for w in client.get("/api/defects/workload?project_id=p1").json()["data"]}

    assert data["d1"]["score"] == 1 and data["d1"]["open_tasks"] == 1  # done task ignored
    assert data["d2"]["score"] == 16 and data["d2"]["overloaded"] is True


def test_overdue_tasks_add_a_penalty(fake_db):
    fake_db.collection("tasks").document("late").set(
        {"project_id": "p1", "assignee_id": "d1", "status": "to_do", "priority": "low", "due_date": "2000-01-01"}
    )

    assert service.calculate_workload("d1")["score"] == 1 + 1 + service.OVERDUE_PENALTY


def test_unassigned_defect_goes_to_least_busy_developer(fake_db):
    response = report()

    assert response.status_code == 201
    defect = response.json()["data"]
    assert defect["assignee_id"] == "d1"
    assert defect["auto_assigned"] is True
    assert defect["reporter_id"] == "q1"
    assert defect["status"] == "open"


def test_auto_assignment_balances_as_defects_arrive(fake_db):
    # d1 starts at 1 point and d2 at 16. Each critical defect adds 5 points.
    # d1 takes the first four (1 -> 6 -> 11 -> 16 -> 21, a tie at 16 goes to d1
    # by id), then d2 is the less busy developer.
    assignees = [report(severity="critical").json()["data"]["assignee_id"] for _ in range(5)]

    assert assignees == ["d1", "d1", "d1", "d1", "d2"]


def test_bonus_for_taking_a_bug_while_overloaded(fake_db):
    defect = report(assignee_id="d2").json()["data"]

    assert defect["assigned_while_overloaded"] is True
    assert defect["auto_assigned"] is False
    assert points(fake_db, "d2") == service.OVERLOAD_BONUS
    assert points(fake_db, "d1") == 0


def test_no_bonus_when_not_overloaded(fake_db):
    report(assignee_id="d1")

    assert points(fake_db, "d1") == 0


def test_resolving_pays_points_with_multiplier_and_speed_bonus(fake_db):
    defect = report(assignee_id="d2", severity="high").json()["data"]
    acting_as(DEV2)

    response = client.patch(f"/api/defects/{defect['id']}", json={"status": "resolved"})

    assert response.status_code == 200
    # bonus 5 + (6 * 1.5 = 9) + speed 2
    assert points(fake_db, "d2") == 5 + 9 + 2


def test_slow_fix_gets_no_speed_bonus(fake_db):
    defect = report(assignee_id="d1", severity="medium").json()["data"]
    old = datetime.now(timezone.utc) - timedelta(hours=100)
    fake_db.collection("defects").document(defect["id"]).update({"assigned_at": old})
    acting_as(DEV1)

    client.patch(f"/api/defects/{defect['id']}", json={"status": "resolved"})

    assert points(fake_db, "d1") == 4


def test_reward_is_paid_only_once(fake_db):
    defect = report(assignee_id="d1", severity="low").json()["data"]
    acting_as(DEV1)

    for status_value in ("resolved", "in_progress", "resolved"):
        client.patch(f"/api/defects/{defect['id']}", json={"status": status_value})

    assert points(fake_db, "d1") == 2 + 2  # low fix + speed, not paid twice


def test_developer_cannot_close_or_edit_details(fake_db):
    defect = report(assignee_id="d1").json()["data"]
    acting_as(DEV1)

    assert client.patch(f"/api/defects/{defect['id']}", json={"status": "closed"}).status_code == 403
    assert client.patch(f"/api/defects/{defect['id']}", json={"title": "x"}).status_code == 403
    assert client.patch(f"/api/defects/{defect['id']}", json={"status": "in_progress"}).status_code == 200


def test_developer_cannot_touch_someone_elses_defect(fake_db):
    defect = report(assignee_id="d1").json()["data"]
    acting_as(DEV2)

    assert client.patch(f"/api/defects/{defect['id']}", json={"status": "resolved"}).status_code == 403


def test_qa_can_close_and_reassign(fake_db):
    defect = report(assignee_id="d1").json()["data"]

    response = client.patch(f"/api/defects/{defect['id']}", json={"assignee_id": "d2", "status": "closed"})

    assert response.status_code == 200
    assert response.json()["data"]["assignee_id"] == "d2"


def test_assignee_must_be_a_developer_on_the_project(fake_db):
    assert report(assignee_id="q1").status_code == 400  # QA is not a developer
    assert report(assignee_id="o1").status_code == 400  # not a member


def test_developer_cannot_report(fake_db):
    acting_as(DEV1)

    assert report().status_code == 403


def test_outsider_cannot_see_project_defects(fake_db):
    defect = report().json()["data"]
    acting_as({"uid": "o1", "role": "project_manager"})

    assert client.get(f"/api/defects/{defect['id']}").status_code == 403
    assert client.get("/api/defects?project_id=p1").status_code == 403


def test_links_must_belong_to_the_project(fake_db):
    assert report(test_case_id="c1").status_code == 201
    assert report(test_case_id="cx").status_code == 400
    assert report(task_id="missing").status_code == 400


def test_list_and_filter(fake_db):
    report(severity="low", assignee_id="d1")
    report(severity="high", assignee_id="d2")

    assert len(client.get("/api/defects?project_id=p1").json()["data"]) == 2
    assert len(client.get("/api/defects?project_id=p1&severity=low").json()["data"]) == 1
    assert len(client.get("/api/defects?project_id=p1&assignee_id=d2").json()["data"]) == 1


def test_leaderboard_sums_points(fake_db):
    defect = report(assignee_id="d2", severity="low").json()["data"]
    acting_as(DEV2)
    client.patch(f"/api/defects/{defect['id']}", json={"status": "resolved"})
    acting_as(QA)

    board = client.get("/api/defects/leaderboard?project_id=p1").json()["data"]

    assert board[0]["user_id"] == "d2" and board[0]["full_name"] == "Dee"
    assert board[0]["points"] == 5 + 3 + 2


def test_only_manager_can_delete(fake_db):
    defect = report().json()["data"]

    assert client.delete(f"/api/defects/{defect['id']}").status_code == 403
    acting_as(MANAGER)
    assert client.delete(f"/api/defects/{defect['id']}").status_code == 200
    assert client.get(f"/api/defects/{defect['id']}").status_code == 404


def test_empty_update_is_rejected(fake_db):
    defect = report().json()["data"]

    assert client.patch(f"/api/defects/{defect['id']}", json={}).status_code == 422