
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
        "status": "planning",
        "start_date": date.today().isoformat(),
        "due_date": None,
        "progress": 0,
        "member_ids": [user_id],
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
