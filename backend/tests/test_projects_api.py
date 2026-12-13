
from fastapi.testclient import TestClient
from app.main import app
from app.middleware.auth import get_current_user
from app.modules.project import service
import pytest
client = TestClient(app)


def mock_current_user():
    return {
        "uid": "test-manager-123",
        "email": "manager@example.com",
        "role": "project_manager"
    }

@pytest.fixture(autouse=True)
def project_auth_override():
    previous = app.dependency_overrides.get(get_current_user)

    app.dependency_overrides[get_current_user] = mock_current_user

    yield

    if previous is None:
        app.dependency_overrides.pop(get_current_user, None)
    else:
        app.dependency_overrides[get_current_user] = previous

def test_create_project(monkeypatch):
    mock_project = {
        "id": "project-123",
        "name": "DevFlow",
        "description": "Software project management platform",
        "manager_id": "test-manager-123",
        "status": "planning",
        "member_ids": ["test-manager-123"]
    }

    def mock_create_project(project_data, current_user):
        assert current_user["uid"] == "test-manager-123"
        return mock_project

    monkeypatch.setattr(
        service,
        "create_project",
        mock_create_project
    )

    response = client.post(
        "/api/projects",
        json={
            "name": "DevFlow",
            "description": "Software project management platform"
        }
    )

    assert response.status_code == 201
    assert response.json()["success"] is True
    assert response.json()["data"]["id"] == "project-123"
    assert response.json()["data"]["manager_id"] == "test-manager-123"

def test_get_projects(monkeypatch):
    mock_projects = [
        {
            "id": "project-123",
            "name": "DevFlow",
            "manager_id": "test-manager-123",
            "member_ids": ["test-manager-123"]
        },
        {
            "id": "project-456",
            "name": "OBE Navigator",
            "manager_id": "another-user",
            "member_ids": ["test-manager-123", "another-user"]
        }
    ]

    def mock_get_projects(current_user):
        assert current_user["uid"] == "test-manager-123"
        return mock_projects

    monkeypatch.setattr(
        service,
        "get_projects",
        mock_get_projects
    )

    response = client.get("/api/projects")

    assert response.status_code == 200
    assert response.json()["success"] is True
    assert len(response.json()["data"]) == 2
    assert response.json()["data"][0]["name"] == "DevFlow"

def test_get_project_not_found(monkeypatch):
    def mock_get_project_by_id(project_id):
        return None

    monkeypatch.setattr(
        service,
        "get_project_by_id",
        mock_get_project_by_id
    )

    response = client.get("/api/projects/nonexistent-project")

    assert response.status_code == 404
    assert response.json()["detail"] == "Project not found"

def test_get_project_forbidden_for_non_member(monkeypatch):
    mock_project = {
        "id": "project-123",
        "name": "DevFlow",
        "manager_id": "another-user",
        "member_ids": ["another-user"]
    }

    def mock_get_project_by_id(project_id):
        return mock_project

    monkeypatch.setattr(
        service,
        "get_project_by_id",
        mock_get_project_by_id
    )

    response = client.get("/api/projects/project-123")

    assert response.status_code == 403
    assert response.json()["detail"] == "You do not have access to this project"

def test_update_project_forbidden_for_non_manager(monkeypatch):
    mock_project = {
        "id": "project-123",
        "name": "DevFlow",
        "manager_id": "another-user",
        "member_ids": ["test-manager-123", "another-user"]
    }

    def mock_get_project_by_id(project_id):
        return mock_project

    monkeypatch.setattr(
        service,
        "get_project_by_id",
        mock_get_project_by_id
    )

    response = client.patch(
        "/api/projects/project-123",
        json={
            "name": "Updated DevFlow"
        }
    )

    assert response.status_code == 403
    assert response.json()["detail"] == (
        "Only the project manager can update this project"
    )

def test_update_project_successfully(monkeypatch):
    mock_project = {
        "id": "project-123",
        "name": "DevFlow",
        "description": "Original description",
        "manager_id": "test-manager-123",
        "member_ids": ["test-manager-123"]
    }

    updated_project = {
        **mock_project,
        "name": "Updated DevFlow"
    }

    def mock_get_project_by_id(project_id):
        return mock_project

    def mock_update_project(project_id, update_data):
        assert project_id == "project-123"
        assert update_data == {"name": "Updated DevFlow"}
        return updated_project

    monkeypatch.setattr(
        service,
        "get_project_by_id",
        mock_get_project_by_id
    )

    monkeypatch.setattr(
        service,
        "update_project",
        mock_update_project
    )

    response = client.patch(
        "/api/projects/project-123",
        json={
            "name": "Updated DevFlow"
        }
    )

    assert response.status_code == 200
    assert response.json()["success"] is True
    assert response.json()["data"]["name"] == "Updated DevFlow"
