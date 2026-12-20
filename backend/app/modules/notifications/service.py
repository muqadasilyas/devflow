
from datetime import date, datetime, timedelta, timezone
import logging
from app.core.firebase import db


COLLECTION = "notifications"
logger = logging.getLogger(__name__)

# Which switch in the user's notification settings controls each type.
TYPE_PREFERENCE = {
    "task_assigned": "task_assignments",
    "project_update": "project_updates",
    "deadline": "deadlines",
    "test_result": "test_results",
    "defect_reported": "defect_updates",
    "defect_status": "defect_updates",
}

def get_notifications(user_id: str):
    """Get all notifications belonging to the authenticated user."""

    docs = (
        db.collection(COLLECTION)
        .where("user_id", "==", user_id)
        .stream()
    )

    notifications = []

    for doc in docs:
        data = doc.to_dict() or {}

        notifications.append({
            "id": doc.id,
            "user_id": data.get("user_id"),
            "type": data.get("type"),
            "title": data.get("title"),
            "message": data.get("message"),
            "link": data.get("link"),
            "read": data.get("read", False),
            "created_at": data.get("created_at")
        })

    notifications.sort(
        key=lambda item: str(item.get("created_at") or ""),
        reverse=True
    )

    return notifications


def mark_notification_read(notification_id: str, user_id: str):
    """Mark a notification as read if it belongs to the user."""

    notification_ref = db.collection(COLLECTION).document(notification_id)
    notification = notification_ref.get()

    if not notification.exists:
        return False

    data = notification.to_dict() or {}

    if data.get("user_id") != user_id:
        return False

    notification_ref.update({"read": True})

    return True


def mark_all_notifications_read(user_id: str):
    """Mark all unread notifications of a user as read."""

    docs = (
        db.collection(COLLECTION)
        .where("user_id", "==", user_id)
        .where("read", "==", False)
        .stream()
    )

    batch = db.batch()
    count = 0
    updated = 0

    for doc in docs:
        batch.update(doc.reference, {"read": True})
        count += 1
        updated += 1

        # Firestore batch limit is 500 operations.
        if count == 500:
            batch.commit()
            batch = db.batch()
            count = 0

    if count:
        batch.commit()

    return updated


def delete_notification(notification_id: str, user_id: str):
    """Delete a notification only if it belongs to the user."""

    notification_ref = db.collection(COLLECTION).document(notification_id)
    notification = notification_ref.get()

    if not notification.exists:
        return False

    data = notification.to_dict() or {}

    if data.get("user_id") != user_id:
        return False

    notification_ref.delete()

    return True


def create_notification(
    user_id: str,
    notification_type: str,
    title: str,
    message: str,
    link: str = None
):
    """Internal helper for creating notifications from backend services."""

    notification_data = {
        "user_id": user_id,
        "type": notification_type,
        "title": title,
        "message": message,
        "link": link,
        "read": False,
        "created_at": datetime.now(timezone.utc)
    }

    result = db.collection(COLLECTION).add(notification_data)

    return {
        "id": result[1].id,
        **notification_data
    }
def notify(
    user_id: str,
    notification_type: str,
    title: str,
    message: str,
    link: str = None
):
    """Send a notification from another module.

    Skips it if the person turned that kind off in their settings. Never
    raises, so a problem here cannot break the action being notified.
    """

    try:
        user = db.collection("users").document(user_id).get()

        if not user.exists:
            return

        preferences = (user.to_dict() or {}).get("notification_preferences") or {}
        switch = TYPE_PREFERENCE.get(notification_type)

        if switch and preferences.get(switch) is False:
            return

        create_notification(user_id, notification_type, title, message, link)
    except Exception:
        logger.exception("Could not send notification")

REMINDER_DAYS = 2


def check_deadlines(user_id: str):
    """Create reminders for this person's tasks that are due soon or overdue.

    Called when they open their notifications. Each task is reminded once per
    stage (due soon, then overdue); the stage is remembered on the task, so a
    deleted reminder does not come back. Never raises.
    """

    try:
        today = date.today()
        soon_limit = (today + timedelta(days=REMINDER_DAYS)).isoformat()

        for document in db.collection("tasks").where("assignee_id", "==", user_id).stream():
            task = document.to_dict() or {}
            due = task.get("due_date")

            if task.get("status") == "done" or not due:
                continue

            if due < today.isoformat():
                stage, title = "overdue", "Task overdue"
            elif due <= soon_limit:
                stage, title = "soon", "Task due soon"
            else:
                continue

            marker = f"{stage}:{due}"

            if task.get("deadline_notice") == marker:
                continue

            notify(
                user_id, "deadline", title,
                f"{task.get('title', 'A task')} is due {due}", "/tasks"
            )
            document.reference.update({"deadline_notice": marker})
    except Exception:
        logger.exception("Could not check deadlines")