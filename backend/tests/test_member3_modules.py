
import pytest

from app.modules.activities import service as activity_service
from app.modules.notifications import service as notification_service
from tests.fake_firestore import FakeFirestore


@pytest.fixture
def fake_db(monkeypatch):
    db = FakeFirestore(
       projects={
        "project-1": {
            "manager_id": "user-1",
            "member_ids": ["user-2"]
             }
        },
            activities={
            "activity-1": {
                "actor_id": "user-1",
                "actor_name": "Rasib",
                "detail": "Task created",
                "context": "Backend",
                "kind": "task",
                "project_id": "project-1",
                "created_at": "2026-12-19T10:00:00+00:00"
            }
        },
        notifications={
            "notification-1": {
                "user_id": "user-1",
                "type": "task_assigned",
                "title": "New task",
                "message": "A task was assigned to you",
                "link": "/tasks/1",
                "read": False,
                "created_at": "2026-12-19T10:00:00+00:00"
            },
            "notification-2": {
                "user_id": "user-2",
                "type": "deadline",
                "title": "Deadline",
                "message": "Task deadline approaching",
                "read": False
            }
        }
    )

    monkeypatch.setattr(activity_service, "db", db)
    monkeypatch.setattr(notification_service, "db", db)

    return db


def test_get_project_activities(fake_db):
    result = activity_service.get_project_activities(
        "project-1",
        {"uid": "user-1"}
    )

    assert result is not None
    assert len(result) == 1
    assert result[0]["actor_name"] == "Rasib"


def test_activity_access_denied(fake_db):
    result = activity_service.get_project_activities(
        "project-1",
        {"uid": "user-3"}
    )

    assert result is None


def test_project_not_found(fake_db):
    result = activity_service.get_project_activities(
        "missing-project",
        {"uid": "user-1"}
    )

    assert result is None


def test_get_user_notifications(fake_db):
    result = notification_service.get_notifications("user-1")

    assert len(result) == 1
    assert result[0]["title"] == "New task"
    assert result[0]["read"] is False


def test_mark_notification_read(fake_db):
    result = notification_service.mark_notification_read(
        "notification-1",
        "user-1"
    )

    assert result is True

    stored = fake_db.collection("notifications").document(
        "notification-1"
    ).get().to_dict()

    assert stored["read"] is True


def test_cannot_mark_other_users_notification(fake_db):
    result = notification_service.mark_notification_read(
        "notification-2",
        "user-1"
    )

    assert result is False


def test_delete_notification(fake_db):
    result = notification_service.delete_notification(
        "notification-1",
        "user-1"
    )

    assert result is True

    stored = fake_db.collection("notifications").document(
        "notification-1"
    ).get()

    assert stored.exists is False


def test_cannot_delete_other_users_notification(fake_db):
    result = notification_service.delete_notification(
        "notification-2",
        "user-1"
    )

    assert result is False


def test_missing_notification(fake_db):
    result = notification_service.mark_notification_read(
        "missing-notification",
        "user-1"
    )

    assert result is False
