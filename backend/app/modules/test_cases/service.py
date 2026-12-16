
from app.core.firebase import db
from app.shared.firestore_utils import add_timestamps


TEST_CASES_COLLECTION = "test_cases"
TASKS_COLLECTION = "tasks"
PROJECTS_COLLECTION = "projects"


def get_task_by_id(task_id: str):
    document = db.collection(TASKS_COLLECTION).document(task_id).get()

    if not document.exists:
        return None

    return {
        "id": document.id,
        **document.to_dict()
    }


def get_project_by_id(project_id: str):
    document = db.collection(PROJECTS_COLLECTION).document(project_id).get()

    if not document.exists:
        return None

    return {
        "id": document.id,
        **document.to_dict()
    }


def create_test_case(test_case_data: dict, current_user: dict):
    """Create a test case linked to an existing project task."""

    project_id = test_case_data["project_id"]
    task_id = test_case_data["task_id"]

    project = get_project_by_id(project_id)

    if project is None:
        return None, "Project not found"

    if current_user["uid"] not in project.get("member_ids", []):
        return None, "You do not have access to this project"

    if task_id:
        task = get_task_by_id(task_id)

        if task is None:
            return None, "Task not found"

        if task.get("project_id") != project_id:
            return None, "Task does not belong to this project"

    assignee_id = test_case_data.get("assignee_id")

    if assignee_id and assignee_id not in project.get("member_ids", []):
        return None, "Assignee must be a member of the project"

    test_case = {
        **test_case_data,
        "status": "active",
        "last_executed_at": None,
        "created_by": current_user["uid"],
    }

    test_case = add_timestamps(test_case, is_new=True)

    document_ref = db.collection(TEST_CASES_COLLECTION).document()
    document_ref.set(test_case)

    return {
        "id": document_ref.id,
        **test_case
    }, None


def get_test_cases(current_user: dict, filters: dict):
    """Get test cases belonging to projects accessible to the user."""

    projects = db.collection(PROJECTS_COLLECTION).where(
        "member_ids", "array_contains", current_user["uid"]
    ).stream()

    project_ids = [project.id for project in projects]

    if not project_ids:
        return []

    all_test_cases = []

    for project_id in project_ids:

        if filters.get("project_id") and filters["project_id"] != project_id:
            continue

        query = db.collection(TEST_CASES_COLLECTION).where(
            "project_id", "==", project_id
        )

        if filters.get("task_id"):
            query = query.where("task_id", "==", filters["task_id"])

        for field in ["status", "priority", "assignee_id", "last_status"]:
            if filters.get(field):
                query = query.where(field, "==", filters[field])

        for document in query.stream():
            all_test_cases.append({
                "id": document.id,
                **document.to_dict()
            })

    return all_test_cases


def get_test_case_by_id(test_case_id: str):
    document = db.collection(TEST_CASES_COLLECTION).document(test_case_id).get()

    if not document.exists:
        return None

    return {
        "id": document.id,
        **document.to_dict()
    }


def update_test_case(test_case_id: str, update_data: dict):
    """Update an existing test case."""

    document_ref = db.collection(TEST_CASES_COLLECTION).document(test_case_id)
    document = document_ref.get()

    if not document.exists:
        return None

    allowed_fields = {
        "title",
        "description",
        "preconditions",
        "steps",
        "expected_result",
        "priority",
        "status",
                "type",
        "assignee_id",
        "actual_result",
        "last_status",
    }

    update_data = {
        key: value
        for key, value in update_data.items()
        if key in allowed_fields and value is not None
    }

    if not update_data:
        return {
            "id": document.id,
            **document.to_dict()
        }

    update_data["updated_at"] = add_timestamps({}, is_new=False)["updated_at"]
    if update_data.get("last_status") not in (None, "not_run"):
        update_data["last_executed_at"] = update_data["updated_at"]

    document_ref.update(update_data)

    updated_document = document_ref.get()

    return {
        "id": updated_document.id,
        **updated_document.to_dict()
    }


def delete_test_case(test_case_id: str):
    """Delete a test case."""

    document_ref = db.collection(TEST_CASES_COLLECTION).document(test_case_id)
    document = document_ref.get()

    if not document.exists:
        return False

    runs = db.collection("test_runs").where(
        "test_case_ids", "array_contains", test_case_id
    ).stream()

    for run in runs:
        data = run.to_dict()
        results = data.get("results", {})
        results.pop(test_case_id, None)

        run.reference.update({
            "test_case_ids": [
                i for i in data["test_case_ids"] if i != test_case_id
            ],
            "results": results,
        })

    defects = db.collection("defects").where(
        "test_case_id", "==", test_case_id
    ).stream()

    for defect in defects:
        defect.reference.update({"test_case_id": None})

    document_ref.delete()

    return True