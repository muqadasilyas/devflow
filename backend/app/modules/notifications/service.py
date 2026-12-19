
from datetime import datetime, timezone

from app.core.firebase import db


COLLECTION = "notifications"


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
