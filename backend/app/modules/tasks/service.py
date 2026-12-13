
from app.core.firebase import db
from app.shared.firestore_utils import add_timestamps


TASKS_COLLECTION = "tasks"
PROJECTS_COLLECTION = "projects"


def get_project_by_id(project_id: str):
    """Retrieve a project by its ID."""

    document = db.collection(PROJECTS_COLLECTION).document(project_id).get()

    if not document.exists:
        return None

    return {
        "id": document.id,
        **document.to_dict()
    }


def create_task(task_data: dict, current_user: dict):
    """Create a task after validating project membership."""

    project_id = task_data["project_id"]
    assignee_id = task_data["assignee_id"]

    project = get_project_by_id(project_id)

    if project is None:
        return None, "Project not found"

    if current_user["uid"] != project.get("manager_id"):
        return None, "Only the project manager can create tasks"

    member_ids = project.get("member_ids", [])

    if current_user["uid"] not in member_ids:
        return None, "You do not have access to this project"

    if assignee_id not in member_ids:
        return None, "Assignee must be a member of the project"

    task = {
        **task_data,
        "due_date": (
            task_data["due_date"].isoformat()
            if hasattr(task_data.get("due_date"), "isoformat")
            else task_data.get("due_date")
        ),
      
        "created_by": current_user["uid"],
        "comments_count": 0,
    }

    task = add_timestamps(task, is_new=True)

    document_ref = db.collection(TASKS_COLLECTION).document()
    document_ref.set(task)

    return {
        "id": document_ref.id,
        **task
    }, None


def get_tasks(current_user: dict, filters: dict):
    """Get tasks from projects accessible to the authenticated user."""

    projects = db.collection(PROJECTS_COLLECTION).where(
        "member_ids", "array_contains", current_user["uid"]
    ).stream()

    project_ids = [project.id for project in projects]

    if not project_ids:
        return []

    all_tasks = []

    for project_id in project_ids:

        if filters.get("project_id") and filters["project_id"] != project_id:
            continue

        query = db.collection(TASKS_COLLECTION).where(
            "project_id", "==", project_id
        )

        for field in ["assignee_id", "status", "priority"]:
            if filters.get(field):
                query = query.where(field, "==", filters[field])

        for task in query.stream():
            all_tasks.append({
                "id": task.id,
                **task.to_dict()
            })

    return all_tasks


def get_task_by_id(task_id: str):
    """Retrieve a task by its ID."""

    document = db.collection(TASKS_COLLECTION).document(task_id).get()

    if not document.exists:
        return None

    return {
        "id": document.id,
        **document.to_dict()
    }


def update_task(task_id: str, update_data: dict):
    """Update permitted task fields."""

    document_ref = db.collection(TASKS_COLLECTION).document(task_id)
    document = document_ref.get()

    if not document.exists:
        return None
    existing_task = document.to_dict()

    if "assignee_id" in update_data:
        project = get_project_by_id(existing_task["project_id"])

        if project is None:
            return None

        if update_data["assignee_id"] not in project.get("member_ids", []):
            return None
    allowed_fields = {
        "title",
        "description",
        "assignee_id",
        "priority",
        "due_date",
        "labels",
    }

    update_data = {
        key: value
        for key, value in update_data.items()
        if key in allowed_fields and value is not None
    }

    if "due_date" in update_data and hasattr(update_data["due_date"], "isoformat"):
        update_data["due_date"] = update_data["due_date"].isoformat()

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


def update_task_status(task_id: str, new_status: str):
    """Update the status of a task."""

    document_ref = db.collection(TASKS_COLLECTION).document(task_id)
    document = document_ref.get()

    if not document.exists:
        return None

    document_ref.update({
        "status": new_status,
        "updated_at": add_timestamps({}, is_new=False)["updated_at"],
    })

    updated_document = document_ref.get()

    return {
        "id": updated_document.id,
        **updated_document.to_dict()
    }
def delete_task(task_id: str):
    db.collection(TASKS_COLLECTION).document(task_id).delete()