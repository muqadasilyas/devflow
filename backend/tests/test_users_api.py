from fastapi.testclient import TestClient
from unittest.mock import MagicMock
from app.modules.users import router as users_router
from app.main import app
from app.middleware.auth import get_current_user, get_firebase_user
client = TestClient(app)


def mock_current_user():
    return {
        "uid": "test-user-123",
        "email": "test@example.com"
    }


app.dependency_overrides[get_current_user] = mock_current_user
app.dependency_overrides[get_firebase_user] = mock_current_user
def test_create_user_profile(monkeypatch):
    mock_db = MagicMock()
    mock_user_ref = MagicMock()

    mock_user_ref.get.return_value.exists = False

    mock_db.collection.return_value.document.return_value = mock_user_ref

    monkeypatch.setattr(users_router, "db", mock_db)

    response = client.post(
        "/api/users/profile",
        json={
            "full_name": "Test User"
        }
    )

    assert response.status_code == 200
    assert response.json()["message"] == "User profile created successfully"

    mock_user_ref.set.assert_called_once()