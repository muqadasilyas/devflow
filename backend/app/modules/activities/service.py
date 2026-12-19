
from datetime import datetime, timezone

from app.core.firebase import db


COLLECTION = "activities"


def get_project_activities(project_id: str, current_user: dict):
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

    activities.sort(
        key=lambda item: str(item.get("created_at") or ""),
        reverse=True
    )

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
