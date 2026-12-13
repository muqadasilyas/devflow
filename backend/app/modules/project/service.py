
from datetime import date

from google.cloud import firestore

from app.core.firebase import db
from app.shared.firestore_utils import add_timestamps


PROJECTS_COLLECTION = "projects"


def create_project(project_data: dict, current_user: dict):
    """Create a project in Firestore."""

    user_id = current_user["uid"]

    project = {
        **project_data,
        "manager_id": user_id,
        "start_date": project_data.get("start_date") or date.today().isoformat(),
        "progress": 0,
        "member_ids": list(dict.fromkeys(
            [user_id, *project_data.get("member_ids", [])]
        )),
        "created_by": user_id,
    }

    project = add_timestamps(project, is_new=True)

    document_ref = db.collection(PROJECTS_COLLECTION).document()

    document_ref.set(project)

    return {
        "id": document_ref.id,
        **project
    }


def get_projects(current_user: dict):
    """Get projects accessible to the authenticated user."""

    user_id = current_user["uid"]

    projects = db.collection(PROJECTS_COLLECTION).where(
        "member_ids", "array_contains", user_id
    ).stream()

    return [
        {
            "id": project.id,
            **project.to_dict()
        }
        for project in projects
    ]


def get_project_by_id(project_id: str):
    """Retrieve one project by its document ID."""

    document_ref = db.collection(PROJECTS_COLLECTION).document(project_id)
    document = document_ref.get()

    if not document.exists:
        return None

    return {
        "id": document.id,
        **document.to_dict()
    }


def update_project(project_id: str, update_data: dict):
    """Update permitted project fields."""

    document_ref = db.collection(PROJECTS_COLLECTION).document(project_id)

    document = document_ref.get()

    if not document.exists:
        return None

    update_data = {
        key: value
        for key, value in update_data.items()
        if value is not None
    }

    if not update_data:
        return {
            "id": document.id,
            **document.to_dict()
        }

    update_data["updated_at"] = add_timestamps({}, is_new=False)["updated_at"]

    document_ref.update(update_data)

    updated_document = document_ref.get()

    return {
        "id": updated_document.id,
        **updated_document.to_dict()
    }

USERS_COLLECTION = "users"

PUBLIC_USER_FIELDS = (
    "full_name", "email", "role", "photo_url",
    "title", "avatar_color", "activity_status"
)


def _public_member(user_id: str, user_data: dict, manager_id: str):
    """Return only the profile fields that teammates may see."""

    return {
        "uid": user_id,
        **{field: user_data.get(field) for field in PUBLIC_USER_FIELDS},
        "is_manager": user_id == manager_id
    }


def find_user_by_email(email: str):
    """Find a registered user's profile by email, or None."""

    matches = db.collection(USERS_COLLECTION).where(
        "email", "==", email.strip().lower()
    ).limit(1).stream()

    for match in matches:
        return {
            "uid": match.id,
            **match.to_dict()
        }

    return None


def add_member(project_id: str, user_id: str):
    """Add a user to the project's member list."""

    document_ref = db.collection(PROJECTS_COLLECTION).document(project_id)

    document_ref.update({
        "member_ids": firestore.ArrayUnion([user_id]),
        "updated_at": add_timestamps({}, is_new=False)["updated_at"]
    })


def remove_member(project_id: str, user_id: str):
    """Remove a user from the project's member list."""

    document_ref = db.collection(PROJECTS_COLLECTION).document(project_id)

    document_ref.update({
        "member_ids": firestore.ArrayRemove([user_id]),
        "updated_at": add_timestamps({}, is_new=False)["updated_at"]
    })


def get_members(project: dict):
    """Return the public profile of every project member."""

    manager_id = project.get("manager_id")
    members = []

    for user_id in project.get("member_ids", []):
        user_doc = db.collection(USERS_COLLECTION).document(user_id).get()

        if user_doc.exists:
            members.append(
                _public_member(user_id, user_doc.to_dict(), manager_id)
            )

    return members

def all_users_exist(user_ids: list):
    return all(
        db.collection(USERS_COLLECTION).document(user_id).get().exists
        for user_id in user_ids
    )


def delete_project(project_id: str):
    """Delete a project and everything that belongs to it."""

    for name in (
        "tasks", "test_cases", "test_runs", "test_executions", "defects"
    ):
        documents = db.collection(name).where(
            "project_id", "==", project_id
        ).stream()

        for document in documents:
            document.reference.delete()

    db.collection(PROJECTS_COLLECTION).document(project_id).delete()