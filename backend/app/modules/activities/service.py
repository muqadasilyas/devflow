
from datetime import datetime, timezone
import logging
from app.core.firebase import db


COLLECTION = "activities"

logger = logging.getLogger(__name__)
def get_project_activities(
    project_id: str,
    current_user: dict,
    kind: str = None,
    limit: int = None
):
    uid = current_user["uid"]

    project = db.collection("projects").document(project_id).get()

    if not project.exists:
        return None

    project_data = project.to_dict() or {}

    member_ids = project_data.get("member_ids", [])
    manager_id = project_data.get("manager_id")

    if uid != manager_id and uid not in member_ids:
        return None

    documents = (
        db.collection(COLLECTION)
        .where("project_id", "==", project_id)
        .stream()
    )

    activities = []

    for doc in documents:
        data = doc.to_dict() or {}

        activities.append({
            "id": doc.id,
            "actor_id": data.get("actor_id"),
            "actor_name": data.get("actor_name"),
            "detail": data.get("detail"),
            "context": data.get("context"),
            "kind": data.get("kind"),
            "project_id": data.get("project_id"),
            "created_at": data.get("created_at")
        })

    if kind:
        activities = [a for a in activities if a.get("kind") == kind]

    activities.sort(
        key=lambda item: str(item.get("created_at") or ""),
        reverse=True
    )

    if limit:
        activities = activities[:min(max(limit, 1), 200)]

    return activities


def create_activity(
    actor_id: str,
    actor_name: str,
    detail: str,
    project_id: str,
    kind: str,
    context: str = None
):
    """
    Internal helper for recording an activity.
    Called by other backend services.
    """

    activity_data = {
        "actor_id": actor_id,
        "actor_name": actor_name,
        "detail": detail,
        "context": context,
        "kind": kind,
        "project_id": project_id,
        "created_at": datetime.now(timezone.utc).isoformat()
    }

    result = db.collection(COLLECTION).add(activity_data)

    return {
        "id": result[1].id,
        **activity_data
    }
def get_user_name(user_id: str):
    document = db.collection("users").document(user_id).get()

    if document.exists:
        data = document.to_dict() or {}
        return data.get("full_name") or data.get("email") or "Someone"

    return "Someone"


def record_activity(
    project_id: str,
    current_user: dict,
    kind: str,
    detail: str,
    context: str = "",
    entity_id: str = ""
):
    """Record a project event from another module.

    Shown as: "<actor> <detail> <context>". Never raises, so a problem here
    cannot break the action being recorded.
    """

    try:
        create_activity(
            current_user["uid"],
            get_user_name(current_user["uid"]),
            detail,
            project_id,
            kind,
            context
        )
    except Exception:
        logger.exception("Could not record activity")