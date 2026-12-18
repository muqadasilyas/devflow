import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.middleware.auth import get_current_user
from app.modules.test_runs import service
from tests.fake_firestore import FakeFirestore

client = TestClient(app)

QA = {"uid": "q1", "email": "q@x.com", "role": "qa_engineer"}


@pytest.fixture
def fake_db(monkeypatch):
    fake = FakeFirestore(
        projects={
            "p1": {"manager_id": "m1", "member_ids": ["m1", "d1", "q1"]},
            "p2": {"manager_id": "m2", "member_ids": ["m2"]},
        },
        test_cases={
            "c1": {"project_id": "p1", "title": "Login", "last_status": "not_run"},
            "c2": {"project_id": "p1", "title": "Logout", "last_status": "not_run"},
            "c3": {"project_id": "p2", "title": "Other project"},
        },
    )
    monkeypatch.setattr(service, "db", fake)
    app.dependency_overrides[get_current_user] = lambda: QA
    yield fake
    app.dependency_overrides.pop(get_current_user, None)


def create_run(**overrides):
    body = {"name": "Sprint 1", "project_id": "p1", "test_case_ids": ["c1", "c2"], **overrides}
    return client.post("/api/test-runs", json=body)


def test_create_run(fake_db):
    response = create_run()

    assert response.status_code == 201
    run = response.json()["data"]
    assert run["executed_by_id"] == "q1"
    assert run["test_case_ids"] == ["c1", "c2"]
    assert run["results"] == {}


def test_cannot_add_test_case_from_another_project(fake_db):
    assert create_run(test_case_ids=["c3"]).status_code == 400


def test_developer_cannot_create_run(fake_db):
    app.dependency_overrides[get_current_user] = lambda: {"uid": "d1", "role": "developer"}

    assert create_run().status_code == 403


def test_outsider_cannot_see_runs(fake_db):
    run_id = create_run().json()["data"]["id"]
    app.dependency_overrides[get_current_user] = lambda: {"uid": "m2", "role": "project_manager"}

    assert client.get(f"/api/test-runs/{run_id}").status_code == 403
    assert client.get("/api/test-runs?project_id=p1").status_code == 403


def test_developer_can_view_runs(fake_db):
    create_run()
    app.dependency_overrides[get_current_user] = lambda: {"uid": "d1", "role": "developer"}

    response = client.get("/api/test-runs?project_id=p1")

    assert response.status_code == 200
    assert len(response.json()["data"]) == 1


def test_record_result_updates_run_test_case_and_history(fake_db):
    run_id = create_run().json()["data"]["id"]

    response = client.put(
        f"/api/test-runs/{run_id}/results/c1",
        json={"status": "failed", "actual_result": "500 error", "notes": "retry"},
    )

    assert response.status_code == 200
    run = client.get(f"/api/test-runs/{run_id}").json()["data"]
    assert run["results"]["c1"]["status"] == "failed"

    case = fake_db.collection("test_cases").document("c1").get().to_dict()
    assert case["last_status"] == "failed"
    assert case["actual_result"] == "500 error"
    assert case["last_executed_at"] is not None

    history = client.get("/api/test-cases/c1/executions").json()["data"]
    assert len(history) == 1 and history[0]["test_run_id"] == run_id


def test_result_for_case_not_in_run_is_rejected(fake_db):
    run_id = create_run(test_case_ids=["c1"]).json()["data"]["id"]

    response = client.put(f"/api/test-runs/{run_id}/results/c2", json={"status": "passed"})

    assert response.status_code == 400


def test_invalid_status_is_rejected(fake_db):
    run_id = create_run().json()["data"]["id"]

    assert client.put(f"/api/test-runs/{run_id}/results/c1", json={"status": "not_run"}).status_code == 422


def test_single_execution_keeps_history(fake_db):
    for status_value in ("failed", "passed"):
        response = client.post("/api/test-cases/c1/executions", json={"status": status_value})
        assert response.status_code == 201

    history = client.get("/api/test-cases/c1/executions").json()["data"]

    assert [e["status"] for e in history] == ["passed", "failed"]  # newest first
    assert fake_db.collection("test_cases").document("c1").get().to_dict()["last_status"] == "passed"


def test_removing_test_case_from_run_drops_its_result(fake_db):
    run_id = create_run().json()["data"]["id"]
    client.put(f"/api/test-runs/{run_id}/results/c1", json={"status": "passed"})
    client.put(f"/api/test-runs/{run_id}/results/c2", json={"status": "failed"})

    response = client.patch(f"/api/test-runs/{run_id}", json={"test_case_ids": ["c2"]})

    assert response.status_code == 200
    assert list(response.json()["data"]["results"]) == ["c2"]


def test_delete_run_keeps_execution_history(fake_db):
    run_id = create_run().json()["data"]["id"]
    client.put(f"/api/test-runs/{run_id}/results/c1", json={"status": "passed"})

    assert client.delete(f"/api/test-runs/{run_id}").status_code == 200
    assert client.get(f"/api/test-runs/{run_id}").status_code == 404
    assert len(client.get("/api/test-cases/c1/executions").json()["data"]) == 1


def test_empty_update_is_rejected(fake_db):
    run_id = create_run().json()["data"]["id"]

    assert client.patch(f"/api/test-runs/{run_id}", json={}).status_code == 422