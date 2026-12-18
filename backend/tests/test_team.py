import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.middleware.auth import get_current_user
from app.modules.team import service
from tests.fake_firestore import FakeFirestore

client = TestClient(app)

MANAGER = {"uid": "m1", "email": "m@x.com", "role": "project_manager"}


@pytest.fixture
def fake_db(monkeypatch):
    fake = FakeFirestore(
        users={
            "m1": {"full_name": "Maya Manager", "email": "m@x.com", "role": "project_manager"},
            "d1": {"full_name": "Dan Dev", "email": "d@x.com", "role": "developer", "title": "Backend"},
            "q1": {"full_name": "Quinn QA", "email": "q@x.com", "role": "qa_engineer"},
            "o1": {"full_name": "Outside Person", "email": "o@x.com", "role": "developer"},
        },
        projects={
            "p1": {"manager_id": "m1", "member_ids": ["m1", "d1", "q1"]},
            "p2": {"manager_id": "m1", "member_ids": ["m1"]},
            "p3": {"manager_id": "o1", "member_ids": ["o1", "d1"]},
        },
        tasks={
            "t1": {"project_id": "p1", "assignee_id": "d1", "status": "in_progress"},
            "t2": {"project_id": "p1", "assignee_id": "d1", "status": "done"},
            "t3": {"project_id": "p1", "assignee_id": "q1", "status": "to_do"},
        },
    )
    monkeypatch.setattr(service, "db", fake)
    app.dependency_overrides[get_current_user] = lambda: MANAGER
    yield fake
    app.dependency_overrides.pop(get_current_user, None)


def ids(response):
    return {m["id"] for m in response.json()["data"]}


def test_lists_only_people_who_share_a_project(fake_db):
    response = client.get("/api/team/members")

    assert response.status_code == 200
    assert ids(response) == {"m1", "d1", "q1"}


def test_member_has_projects_and_active_task_count(fake_db):
    members = {m["id"]: m for m in client.get("/api/team/members").json()["data"]}

    assert members["d1"]["active_task_count"] == 1  # the done task is not counted
    assert members["d1"]["project_ids"] == ["p1"]


def test_filters_by_role_and_search(fake_db):
    assert ids(client.get("/api/team/members?role=qa_engineer")) == {"q1"}
    assert ids(client.get("/api/team/members?search=backend")) == {"d1"}


def test_update_title_and_projects(fake_db):
    response = client.patch(
        "/api/team/members/d1", json={"title": "Lead dev", "project_ids": ["p1", "p2"]}
    )

    assert response.status_code == 200
    assert response.json()["data"]["title"] == "Lead dev"
    assert set(response.json()["data"]["project_ids"]) == {"p1", "p2"}
    assert "d1" in fake_db.collection("projects").document("p2").get().to_dict()["member_ids"]


def test_cannot_assign_to_projects_you_do_not_manage(fake_db):
    response = client.patch("/api/team/members/d1", json={"project_ids": ["p3"]})

    assert response.status_code == 403


def test_cannot_edit_someone_outside_your_projects(fake_db):
    response = client.patch("/api/team/members/o1", json={"title": "Hacker"})

    assert response.status_code == 404


def test_cannot_change_own_role(fake_db):
    response = client.patch("/api/team/members/m1", json={"role": "developer"})

    assert response.status_code == 400


def test_change_role_of_member(fake_db):
    response = client.patch("/api/team/members/q1", json={"role": "developer"})

    assert response.status_code == 200
    assert fake_db.collection("users").document("q1").get().to_dict()["role"] == "developer"


def test_empty_update_is_rejected(fake_db):
    assert client.patch("/api/team/members/d1", json={}).status_code == 422


def test_remove_member_from_managed_projects_only(fake_db):
    response = client.delete("/api/team/members/d1")

    assert response.status_code == 200
    assert fake_db.collection("projects").document("p1").get().to_dict()["member_ids"] == ["m1", "q1"]
    assert "d1" in fake_db.collection("projects").document("p3").get().to_dict()["member_ids"]


def test_cannot_remove_yourself(fake_db):
    assert client.delete("/api/team/members/m1").status_code == 400


def test_developer_cannot_manage_team(fake_db):
    app.dependency_overrides[get_current_user] = lambda: {"uid": "d1", "role": "developer"}

    assert client.delete("/api/team/members/q1").status_code == 403
    assert client.patch("/api/team/members/q1", json={"title": "x"}).status_code == 403