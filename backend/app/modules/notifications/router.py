
from fastapi import APIRouter, Depends, HTTPException

from app.middleware.auth import get_current_user
from app.modules.notifications.service import (
    get_notifications,
    mark_notification_read,
    mark_all_notifications_read,
    delete_notification,
    check_deadlines
)


router = APIRouter(
    prefix="/api/notifications",
    tags=["Notifications"]
)


@router.get("")
def list_notifications(
    current_user: dict = Depends(get_current_user)
):
    check_deadlines(current_user["uid"])  # adds "due soon" and "overdue" reminders
    notifications = get_notifications(current_user["uid"])

    return {
        "success": True,
        "message": "Notifications retrieved successfully",
        "data": notifications
    }


@router.patch("/read-all")
def read_all_notifications(
    current_user: dict = Depends(get_current_user)
):
    count = mark_all_notifications_read(current_user["uid"])

    return {
        "success": True,
        "message": "All notifications marked as read",
        "data": {"updated_count": count}
    }


@router.patch("/{notification_id}/read")
def read_notification(
    notification_id: str,
    current_user: dict = Depends(get_current_user)
):
    success = mark_notification_read(
        notification_id,
        current_user["uid"]
    )

    if not success:
        raise HTTPException(
            status_code=404,
            detail="Notification not found"
        )

    return {
        "success": True,
        "message": "Notification marked as read",
        "data": {"id": notification_id, "read": True}
    }


@router.delete("/{notification_id}")
def remove_notification(
    notification_id: str,
    current_user: dict = Depends(get_current_user)
):
    success = delete_notification(
        notification_id,
        current_user["uid"]
    )

    if not success:
        raise HTTPException(
            status_code=404,
            detail="Notification not found"
        )

    return {
        "success": True,
        "message": "Notification deleted successfully",
        "data": {"id": notification_id}
    }
