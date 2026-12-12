
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.middleware.auth import get_current_user
from app.modules.test_cases import service


client = TestClient(app)


@pytest.fixture
def auth_override():
    previous = app.dependency_overrides.get(get_current_user)

    def mock_current_user():
        return {
            "uid": "manager-123",
            "email": "manager@example.com",
            "role": "developer"
        }

    app.dependency_overrides[get_current_user] = mock_current_user

    yield

    if previous is None:
        app.dependency_overrides.pop(get_current_user, None)
    else:
        app.dependency_overrides[get_current_user] = previous


def test_manager_can_create_test_case(monkeypatch, auth_override):
    project = {
        "id": "project-123",
        "manager_id": "manager-123",
        "member_ids": ["manager-123"]
    }

    mock_test_case = {
        "id": "case-123",
        "project_id": "project-123",
        "task_id": "task-123",
        "title": "Login test"
    }

    monkeypatch.setattr(
        service,
        "get_project_by_id",
        lambda project_id: project
    )

    def mock_create_test_case(data, current_user):
        return mock_test_case, None

    monkeypatch.setattr(
        service,
        "create_test_case",
        mock_create_test_case
    )

    response = client.post(
        "/api/test-cases",
        json={
            "project_id": "project-123",
            "task_id": "task-123",
            "title": "Login test",
            "description": "Verify login functionality",
            "steps": ["Open login page", "Enter credentials"],
            "expected_result": "User logs in successfully",
            "priority": "high"
        }
    )

    assert response.status_code == 201
    assert response.json()["success"] is True
    assert response.json()["data"]["id"] == "case-123"


def test_developer_cannot_create_test_case(monkeypatch, auth_override):
    project = {
        "id": "project-123",
        "manager_id": "another-user",
        "member_ids": ["manager-123"]
    }

    monkeypatch.setattr(
        service,
        "get_project_by_id",
        lambda project_id: project
    )

    response = client.post(
        "/api/test-cases",
        json={
            "project_id": "project-123",
            "task_id": "task-123",
            "title": "Login test",
            "description": "Verify login functionality",
            "steps": ["Open login page"],
            "expected_result": "Login successful",
            "priority": "high"
        }
    )

    assert response.status_code == 403


def test_task_from_another_project_is_rejected(monkeypatch, auth_override):
    project = {
        "id": "project-123",
        "manager_id": "manager-123",
        "member_ids": ["manager-123"]
    }

    monkeypatch.setattr(
        service,
        "get_project_by_id",
        lambda project_id: project
    )

    def mock_create_test_case(data, current_user):
        return None, "Task does not belong to this project"

    monkeypatch.setattr(
        service,
        "create_test_case",
        mock_create_test_case
    )

    response = client.post(
        "/api/test-cases",
        json={
            "project_id": "project-123",
            "task_id": "task-from-another-project",
            "title": "Login test",
            "description": "Verify login functionality",
            "steps": ["Open login page"],
            "expected_result": "Login successful",
            "priority": "high"
        }
    )

    assert response.status_code == 400
    assert response.json()["detail"] == (
        "Task does not belong to this project"
    )
