from app.core.firebase import db
from app.shared.firestore_utils import add_timestamps


USERS_COLLECTION = "users"
PROJECTS_COLLECTION = "projects"
TASKS_COLLECTION = "tasks"

PUBLIC_FIELDS = (
    "full_name", "email", "role", "photo_url",
    "title", "avatar_color", "activity_status"
)


class TeamError(Exception):
    def __init__(self, message: str, status_code: int):
        self.message = message
        self.status_code = status_code
        super().__init__(message)


def _projects_of(user_id: str):
    documents = db.collection(PROJECTS_COLLECTION).where(
        "member_ids", "array_contains", user_id
    ).stream()

    return [{"id": d.id, **d.to_dict()} for d in documents]


def _member_view(user_id: str, user: dict, project_ids: list, active_tasks: int):
    return {
        "id": user_id,
        **{field: user.get(field) for field in PUBLIC_FIELDS},
        "project_ids": project_ids,
        "active_task_count": active_tasks,
    }


def _active_task_counts(project_ids: list):
    counts = {}

    for project_id in project_ids:
        tasks = db.collection(TASKS_COLLECTION).where(
            "project_id", "==", project_id
        ).stream()

        for task in tasks:
            data = task.to_dict()

            if data.get("status") != "done" and data.get("assignee_id"):
                assignee = data["assignee_id"]
                counts[assignee] = counts.get(assignee, 0) + 1

    return counts


def get_team_members(current_user: dict, search: str = None, role: str = None):
    """People who share at least one project with the current user."""

    projects = _projects_of(current_user["uid"])
    memberships = {}

    for project in projects:
        for member_id in project.get("member_ids", []):
            memberships.setdefault(member_id, []).append(project["id"])

    counts = _active_task_counts([p["id"] for p in projects])
    members = []

    for user_id, project_ids in memberships.items():
        document = db.collection(USERS_COLLECTION).document(user_id).get()

        if not document.exists:
            continue

        members.append(
            _member_view(user_id, document.to_dict(), project_ids, counts.get(user_id, 0))
        )

    if role:
        members = [m for m in members if m["role"] == role]

    if search:
        term = search.lower()
        members = [
            m for m in members
            if term in " ".join(
                str(m.get(f) or "") for f in ("full_name", "email", "title")
            ).lower()
        ]

    return sorted(members, key=lambda m: (m["full_name"] or "").lower())


def update_team_member(manager_id: str, user_id: str, update_data: dict):
    """Update a member's title, role or project assignments."""

    my_projects = _projects_of(manager_id)
    owned = {p["id"]: p for p in my_projects if p["manager_id"] == manager_id}
    shared = [p for p in my_projects if user_id in p.get("member_ids", [])]

    if not shared:
        raise TeamError("Member not found in your projects", 404)

    user_ref = db.collection(USERS_COLLECTION).document(user_id)
    user = user_ref.get().to_dict()

    if not any(p["id"] in owned for p in shared) and "project_ids" not in update_data:
        raise TeamError("You can only edit members of projects you manage", 403)

    profile_changes = {}

    if update_data.get("title") is not None:
        profile_changes["title"] = update_data["title"]

    if update_data.get("role") is not None and update_data["role"] != user.get("role"):
        if user_id == manager_id:
            raise TeamError("You cannot change your own role", 400)

        managed_by_user = db.collection(PROJECTS_COLLECTION).where(
            "manager_id", "==", user_id
        ).stream()

        if any(True for _ in managed_by_user):
            raise TeamError("This user manages a project, so their role cannot change", 400)

        profile_changes["role"] = update_data["role"]

    wanted = update_data.get("project_ids")

    if wanted is not None:
        not_owned = [pid for pid in wanted if pid not in owned]

        if not_owned:
            raise TeamError("You can only assign people to projects you manage", 403)

        for project_id, project in owned.items():
            members = project.get("member_ids", [])
            ref = db.collection(PROJECTS_COLLECTION).document(project_id)

            if project_id in wanted and user_id not in members:
                ref.update(add_timestamps({"member_ids": members + [user_id]}, is_new=False))
            elif (
                project_id not in wanted
                and user_id in members
                and user_id != project["manager_id"]
            ):
                ref.update(add_timestamps(
                    {"member_ids": [m for m in members if m != user_id]}, is_new=False
                ))

    if profile_changes:
        user_ref.update(add_timestamps(profile_changes, is_new=False))
        user.update(profile_changes)

    projects_now = [
        p["id"] for p in _projects_of(manager_id) if user_id in p.get("member_ids", [])
    ]
    counts = _active_task_counts(projects_now)

    return _member_view(user_id, user, projects_now, counts.get(user_id, 0))


def remove_team_member(manager_id: str, user_id: str):
    """Remove a person from every project the current user manages."""

    if user_id == manager_id:
        raise TeamError("You cannot remove yourself", 400)

    removed_from = []

    for project in _projects_of(manager_id):
        if project["manager_id"] != manager_id:
            continue

        members = project.get("member_ids", [])

        if user_id in members:
            db.collection(PROJECTS_COLLECTION).document(project["id"]).update(
                add_timestamps({"member_ids": [m for m in members if m != user_id]}, is_new=False)
            )
            removed_from.append(project["id"])

    if not removed_from:
        raise TeamError("Member not found in projects you manage", 404)

    return removed_from