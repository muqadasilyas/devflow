from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.middleware.auth import get_current_user
from app.modules.activities import service as activities
from app.modules.defects import service as defects
from app.modules.test_runs import service as test_runs
from tests.fake_firestore import FakeFirestore

client = TestClient(app)

MANAGER = {"uid": "m1", "role": "project_manager"}
QA = {"uid": "q1", "role": "qa_engineer"}
DEV = {"uid": "d1", "role": "developer"}
OUTSIDER = {"uid": "o1", "role": "project_manager"}


@pytest.fixture
def fake_db(monkeypatch):
    fake = FakeFirestore(
        users={
            "m1": {"full_name": "Maya Manager", "role": "project_manager"},
            "q1": {"full_name": "Quinn QA", "role": "qa_engineer"},
            "d1": {"full_name": "Dan Dev", "role": "developer"},
            "o1": {"email": "o@x.com", "role": "project_manager"},
        },
        projects={
            "p1": {"manager_id": "m1", "member_ids": ["m1", "q1", "d1"]},
            "p2": {"manager_id": "m1", "member_ids": ["m1"]},
            "p3": {"manager_id": "o1", "member_ids": ["o1"]},
        },
        test_cases={"c1": {"project_id": "p1", "title": "Login works"}},
    )
    for module in (activities, defects, test_runs):
        monkeypatch.setattr(module, "db", fake)
    app.dependency_overrides[get_current_user] = lambda: MANAGER
    yield fake
    app.dependency_overrides.pop(get_current_user, None)


def acting_as(user):
    app.dependency_overrides[get_current_user] = lambda: user


def feed(query="project_id=p1"):
    return client.get(f"/api/activities?{query}").json()["data"]


def test_record_activity_stores_the_event(fake_db):
    activities.record_activity("p1", MANAGER, "task", "created task", "Build login", "t1")

    event = feed()[0]
    assert event["actor_name"] == "Maya Manager"
    assert event["kind"] == "task"
    assert event["detail"] == "created task"
    assert event["context"] == "Build login"
    assert event["created_at"] is not None


def test_name_falls_back_to_email_then_someone(fake_db):
    activities.record_activity("p1", OUTSIDER, "project", "created project", "X")
    activities.record_activity("p1", {"uid": "ghost"}, "project", "created project", "Y")

    names = {e["context"]: e["actor_name"] for e in feed("project_id=p1")}
    # OUTSIDER is not on p1 but the event itself is stored by whoever calls record_activity
    assert names == {"X": "o@x.com", "Y": "Someone"}


def test_a_failure_while_recording_never_breaks_the_action(fake_db, monkeypatch):
    class Broken:
        def collection(self, name):
            raise RuntimeError("database down")

    monkeypatch.setattr(activities, "db", Broken())

    activities.record_activity("p1", MANAGER, "task", "created task", "x")  # must not raise


def test_feed_is_newest_first_and_limited(fake_db):
    now = datetime.now(timezone.utc)
    for i in range(5):
        fake_db.collection("activities").document(f"a{i}").set({
            "project_id": "p1", "kind": "task", "detail": f"event {i}",
            "created_at": now - timedelta(minutes=10 - i),
        })

    events = feed("project_id=p1&limit=3")

    assert [e["detail"] for e in events] == ["event 4", "event 3", "event 2"]


def test_filter_by_kind(fake_db):
    activities.record_activity("p1", MANAGER, "task", "created task", "A")
    activities.record_activity("p1", MANAGER, "defect", "reported defect", "B")

    assert [e["context"] for e in feed("project_id=p1&kind=defect")] == ["B"]
    assert client.get("/api/activities?project_id=p1&kind=nonsense").status_code == 422


def test_without_project_id_returns_all_my_projects_only(fake_db):
    activities.record_activity("p1", MANAGER, "task", "created task", "mine 1")
    activities.record_activity("p2", MANAGER, "task", "created task", "mine 2")
    activities.record_activity("p3", OUTSIDER, "task", "created task", "not mine")

    assert {e["context"] for e in feed("")} == {"mine 1", "mine 2"}


def test_access_control(fake_db):
    acting_as(OUTSIDER)

    assert client.get("/api/activities?project_id=p1").status_code == 403
    assert client.get("/api/activities?project_id=nope").status_code == 404


def test_developer_can_read_the_feed(fake_db):
    activities.record_activity("p1", MANAGER, "task", "created task", "A")
    acting_as(DEV)

    assert len(feed()) == 1


# ---- events recorded by the other modules --------------------------------

def test_reporting_and_moving_a_defect_is_recorded(fake_db):
    acting_as(QA)
    created = client.post("/api/defects", json={"title": "Crash", "project_id": "p1", "severity": "high"})
    defect_id = created.json()["data"]["id"]
    acting_as(DEV)
    client.patch(f"/api/defects/{defect_id}", json={"status": "in_progress"})

    events = feed("project_id=p1&kind=defect")

    assert [e["detail"] for e in events] == ["moved defect to in progress", "reported defect (assigned automatically)"]
    assert events[0]["actor_name"] == "Dan Dev" and events[0]["context"] == "Crash"


def test_test_runs_and_results_are_recorded(fake_db):
    acting_as(QA)
    run = client.post("/api/test-runs", json={"name": "Sprint 1", "project_id": "p1", "test_case_ids": ["c1"]})
    run_id = run.json()["data"]["id"]
    client.put(f"/api/test-runs/{run_id}/results/c1", json={"status": "failed"})
    client.post("/api/test-cases/c1/executions", json={"status": "passed"})

    details = [(e["detail"], e["context"]) for e in feed("project_id=p1&kind=test")]

    assert ("created test run", "Sprint 1") in details
    assert ("marked a test case failed in test run", "Sprint 1") in details
    assert ("marked a test case passed", "Login works") in details