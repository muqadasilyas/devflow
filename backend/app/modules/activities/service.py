import logging

from app.core.firebase import db
from app.shared.firestore_utils import add_timestamps


ACTIVITIES_COLLECTION = "activities"
PROJECTS_COLLECTION = "projects"
USERS_COLLECTION = "users"

DEFAULT_LIMIT = 50
MAX_LIMIT = 200

logger = logging.getLogger(__name__)


class ActivityError(Exception):
    def __init__(self, message: str, status_code: int):
        self.message = message
        self.status_code = status_code
        super().__init__(message)


def get_user_name(user_id: str):
    document = db.collection(USERS_COLLECTION).document(user_id).get()

    if document.exists:
        data = document.to_dict()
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
    """Save one project event.

    Shown as: "<actor> <detail> <context>", for example
    "Maya created task Build login page".
    Never raises, so a problem here cannot break the action being recorded.
    """

    try:
        db.collection(ACTIVITIES_COLLECTION).document().set(add_timestamps({
            "project_id": project_id,
            "actor_id": current_user["uid"],
            "actor_name": get_user_name(current_user["uid"]),
            "kind": kind,
            "detail": detail,
            "context": context,
            "entity_id": entity_id,
        }))
    except Exception:
        logger.exception("Could not record activity")


def get_activities(
    current_user: dict,
    project_id: str = None,
    kind: str = None,
    limit: int = DEFAULT_LIMIT
):
    if project_id:
        document = db.collection(PROJECTS_COLLECTION).document(project_id).get()

        if not document.exists:
            raise ActivityError("Project not found", 404)

        if current_user["uid"] not in document.to_dict().get("member_ids", []):
            raise ActivityError("You do not have access to this project", 403)

        project_ids = [project_id]
    else:
        projects = db.collection(PROJECTS_COLLECTION).where(
            "member_ids", "array_contains", current_user["uid"]
        ).stream()
        project_ids = [p.id for p in projects]

    activities = []

    for pid in project_ids:
        documents = db.collection(ACTIVITIES_COLLECTION).where(
            "project_id", "==", pid
        ).stream()
        activities.extend({"id": d.id, **d.to_dict()} for d in documents)

    if kind:
        activities = [a for a in activities if a.get("kind") == kind]

    activities.sort(key=lambda a: a["created_at"], reverse=True)

    return activities[:min(max(limit, 1), MAX_LIMIT)]