"""Events from tasks, projects, defects and test runs reach Activities and Notifications."""

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.middleware.auth import get_current_user
from app.modules.activities import service as activities
from app.modules.defects import service as defects
from app.modules.notifications import service as notifications
from app.modules.project import service as project_service
from app.modules.tasks import service as tasks_service
from app.modules.test_runs import service as test_runs
from tests.fake_firestore import FakeFirestore

client = TestClient(app)

MANAGER = {"uid": "m1", "email": "m@x.com", "role": "project_manager"}
QA = {"uid": "q1", "email": "q@x.com", "role": "qa_engineer"}
DEV = {"uid": "d1", "email": "d@x.com", "role": "developer"}


def acting_as(user):
    app.dependency_overrides[get_current_user] = lambda: user


@pytest.fixture
def fake_db(monkeypatch):
    fake = FakeFirestore(
        users={
            "m1": {"full_name": "Maya", "email": "m@x.com", "role": "project_manager"},
            "q1": {"full_name": "Quinn", "email": "q@x.com", "role": "qa_engineer"},
            "d1": {"full_name": "Dan", "email": "d@x.com", "role": "developer"},
            "n1": {"full_name": "Newbie", "email": "n@x.com", "role": "developer"},
        },
        projects={"p1": {"name": "Shop", "manager_id": "m1", "member_ids": ["m1", "q1", "d1"]}},
        test_cases={"c1": {"project_id": "p1", "title": "Login works"}},
    )
    for module in (activities, notifications, defects, test_runs, project_service, tasks_service):
        monkeypatch.setattr(module, "db", fake)
    acting_as(QA)
    yield fake
    app.dependency_overrides.pop(get_current_user, None)


def inbox(fake, user_id):
    return [
        d.to_dict() for d in fake.collection("notifications").where("user_id", "==", user_id).stream()
    ]


def titles(fake, user_id):
    return sorted(n["title"] for n in inbox(fake, user_id))


def report(**overrides):
    body = {"title": "Login crashes", "project_id": "p1", "severity": "high", **overrides}
    return client.post("/api/defects", json=body)


def test_new_defect_notifies_the_developer_and_says_why(fake_db):
    report()

    note = inbox(fake_db, "d1")[0]
    assert note["title"] == "Defect assigned to you"
    assert "lowest workload" in note["message"]
    assert note["read"] is False
    assert inbox(fake_db, "q1") == []  # the reporter is not notified about their own action


def test_critical_defect_also_alerts_the_manager(fake_db):
    report(severity="critical")

    assert titles(fake_db, "m1") == ["Critical defect reported"]
    assert titles(fake_db, "d1") == ["Defect assigned to you"]


def test_resolving_notifies_the_reporter_and_pays_the_developer(fake_db):
    defect_id = report().json()["data"]["id"]
    acting_as(DEV)
    client.patch(f"/api/defects/{defect_id}", json={"status": "resolved"})

    assert "Defect ready for retest" in titles(fake_db, "q1")
    assert any(t.startswith("You earned") for t in titles(fake_db, "d1"))
    assert "Defect ready for retest" not in titles(fake_db, "d1")  # they made the change

def test_reassigning_notifies_the_new_developer(fake_db):
    defect_id = report().json()["data"]["id"]
    fake_db.collection("users").document("d2").set({"full_name": "Dee", "role": "developer"})
    fake_db.collection("projects").document("p1").update({"member_ids": ["m1", "q1", "d1", "d2"]})

    client.patch(f"/api/defects/{defect_id}", json={"assignee_id": "d2"})

    assert titles(fake_db, "d2") == ["Defect assigned to you"]


def test_a_turned_off_setting_blocks_that_kind_of_notification(fake_db):
    fake_db.collection("users").document("d1").update({"notification_preferences": {"defect_updates": False}})

    report()

    assert inbox(fake_db, "d1") == []


def test_failed_test_notifies_the_manager_but_passing_does_not(fake_db):
    client.post("/api/test-cases/c1/executions", json={"status": "passed"})
    assert inbox(fake_db, "m1") == []

    client.post("/api/test-cases/c1/executions", json={"status": "failed"})

    note = inbox(fake_db, "m1")[0]
    assert note["title"] == "Test failed" and note["message"] == "Login works"


def test_task_assignment_and_status_notifications(fake_db):
    acting_as(MANAGER)
    body = {"title": "Build cart", "description": "d", "project_id": "p1", "assignee_id": "d1", "priority": "low"}
    task_id = client.post("/api/tasks", json=body).json()["data"]["id"]
    client.post("/api/tasks", json={**body, "assignee_id": "m1"})  # assigned to herself

    assert titles(fake_db, "d1") == ["New task assigned to you"]
    assert inbox(fake_db, "m1") == []

    acting_as(DEV)
    client.patch(f"/api/tasks/{task_id}/status", json={"status": "in_progress"})

    assert titles(fake_db, "m1") == ["Task status changed"]


def test_adding_a_member_notifies_them_and_is_recorded(fake_db):
    acting_as(MANAGER)

    response = client.post("/api/projects/p1/members", json={"email": "n@x.com"})

    assert response.status_code == 201 or response.status_code == 200
    assert titles(fake_db, "n1") == ["You were added to a project"]

    feed = client.get("/api/activities?project_id=p1").json()["data"]
    assert (feed[0]["actor_name"], feed[0]["detail"], feed[0]["context"]) == ("Maya", "added member", "Newbie")


def test_activity_feed_supports_kind_and_limit(fake_db):
    acting_as(MANAGER)
    for i in range(3):
        activities.record_activity("p1", MANAGER, "task", "created task", f"T{i}")
    activities.record_activity("p1", MANAGER, "defect", "reported defect", "D")

    assert len(client.get("/api/activities?project_id=p1&limit=2").json()["data"]) == 2
    kinds = {a["kind"] for a in client.get("/api/activities?project_id=p1&kind=defect").json()["data"]}
    assert kinds == {"defect"}


def test_a_broken_database_cannot_break_the_action(fake_db, monkeypatch):
    class Broken:
        def collection(self, name):
            raise RuntimeError("down")

    monkeypatch.setattr(notifications, "db", Broken())
    monkeypatch.setattr(activities, "db", Broken())

    assert report().status_code == 201

def test_invitation_notifies_an_existing_user_and_acceptance_notifies_the_manager(fake_db, monkeypatch):
    from app.modules.invitations import service as invitations

    monkeypatch.setattr(invitations, "db", fake_db)
    acting_as(MANAGER)

    created = client.post("/api/invitations", json={"email": "n@x.com", "project_id": "p1"})

    assert created.status_code == 200
    assert titles(fake_db, "n1") == ["You were invited to a project"]
    feed = client.get("/api/activities?project_id=p1").json()["data"]
    assert (feed[0]["detail"], feed[0]["context"]) == ("invited", "n@x.com")

    acting_as({"uid": "n1", "email": "n@x.com", "role": "developer"})
    client.post(f"/api/invitations/{created.json()['data']['id']}/accept")

    assert "n1" in fake_db.collection("projects").document("p1").get().to_dict()["member_ids"]
    assert titles(fake_db, "m1") == ["Invitation accepted"]


def test_invitation_for_an_email_without_an_account_still_works(fake_db, monkeypatch):
    from app.modules.invitations import service as invitations

    monkeypatch.setattr(invitations, "db", fake_db)
    acting_as(MANAGER)

    response = client.post("/api/invitations", json={"email": "nobody@x.com", "project_id": "p1"})

    assert response.status_code == 200

def test_resolved_defect_asks_the_qa_of_the_linked_test_case_to_retest(fake_db):
    fake_db.collection("users").document("q2").set({"full_name": "Quentin", "role": "qa_engineer"})
    fake_db.collection("projects").document("p1").update({"member_ids": ["m1", "q1", "d1", "q2"]})
    fake_db.collection("test_cases").document("c1").update({"assignee_id": "q2"})
    defect_id = report(test_case_id="c1").json()["data"]["id"]

    acting_as(DEV)
    client.patch(f"/api/defects/{defect_id}", json={"status": "resolved"})

    assert titles(fake_db, "q1") == ["Defect ready for retest"]  # the reporter
    assert titles(fake_db, "q2") == ["Defect ready for retest"]  # the test case's tester
    assert "retest" in inbox(fake_db, "q1")[0]["message"]


def test_failed_retest_reopens_and_tells_the_developer(fake_db):
    defect_id = report().json()["data"]["id"]
    acting_as(DEV)
    client.patch(f"/api/defects/{defect_id}", json={"status": "resolved"})

    acting_as(QA)
    client.patch(f"/api/defects/{defect_id}", json={"status": "open"})

    assert "Defect reopened" in titles(fake_db, "d1")


def test_deadline_reminders_once_per_stage(fake_db):
    from datetime import date, timedelta

    today = date.today()
    tasks = fake_db.collection("tasks")
    tasks.document("late").set({"title": "Late one", "assignee_id": "d1", "status": "to_do",
                                "due_date": (today - timedelta(days=1)).isoformat()})
    tasks.document("soon").set({"title": "Soon one", "assignee_id": "d1", "status": "to_do",
                                "due_date": (today + timedelta(days=1)).isoformat()})
    tasks.document("far").set({"title": "Far one", "assignee_id": "d1", "status": "to_do",
                               "due_date": (today + timedelta(days=30)).isoformat()})
    tasks.document("done").set({"title": "Done one", "assignee_id": "d1", "status": "done",
                                "due_date": (today - timedelta(days=5)).isoformat()})
    acting_as(DEV)

    first = client.get("/api/notifications").json()["data"]
    assert sorted(n["title"] for n in first) == ["Task due soon", "Task overdue"]

    # Opening again does not repeat them, and deleting one does not bring it back.
    client.delete(f"/api/notifications/{first[0]['id']}")
    second = client.get("/api/notifications").json()["data"]
    assert len(second) == 1


def test_deadline_reminders_respect_the_setting(fake_db):
    fake_db.collection("tasks").document("late").set({
        "title": "Late", "assignee_id": "d1", "status": "to_do", "due_date": "2020-01-01"})
    fake_db.collection("users").document("d1").update({"notification_preferences": {"deadlines": False}})
    acting_as(DEV)

    assert client.get("/api/notifications").json()["data"] == []