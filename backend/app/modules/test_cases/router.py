
from fastapi import APIRouter, Depends, HTTPException
from app.modules.activities.service import record_activity
from app.middleware.auth import get_current_user
from app.modules.test_cases.schemas import TestCaseCreate, TestCaseUpdate
from app.modules.test_cases import service


router = APIRouter(
    prefix="/api/test-cases",
    tags=["Test Cases"]
)


def can_manage_test_cases(current_user: dict, project: dict):
    role = current_user.get("role")
    user_id = current_user["uid"]

    return (
        role == "admin"
        or project.get("manager_id") == user_id
        or (
            role == "qa_engineer"
            and user_id in project.get("member_ids", [])
        )
    )


def can_view_test_case(current_user: dict, test_case: dict):
    role = current_user.get("role")
    user_id = current_user["uid"]

    project = service.get_project_by_id(test_case["project_id"])

    if project is None:
        return False

    if user_id not in project.get("member_ids", []):
        return False

    if (
        role == "admin"
        or project.get("manager_id") == user_id
        or role == "qa_engineer"
    ):
        return True

    if role == "developer":
        if not test_case.get("task_id"):
            return True

        task = service.get_task_by_id(test_case["task_id"])

        return (
            task is not None
            and task.get("assignee_id") == user_id
        )

    return False


@router.post("", status_code=201)
def create_test_case(
    test_case_data: TestCaseCreate,
    current_user: dict = Depends(get_current_user)
):
    project = service.get_project_by_id(test_case_data.project_id)

    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")

    if not can_manage_test_cases(current_user, project):
        raise HTTPException(
            status_code=403,
            detail="You are not allowed to create test cases"
        )

    test_case, error = service.create_test_case(
        test_case_data.model_dump(mode="json"),
        current_user
    )

    if error:
        if error in ["Task not found", "Project not found"]:
            raise HTTPException(status_code=404, detail=error)

        raise HTTPException(status_code=400, detail=error)
    record_activity(
        test_case["project_id"], current_user, "test", "created test case",
        test_case["title"], test_case["id"]
    )
    return {
        "success": True,
        "message": "Test case created successfully",
        "data": test_case
    }


@router.get("")
def get_test_cases(
    project_id: str = None,
    task_id: str = None,
    status: str = None,
    priority: str = None,
    assignee_id: str = None,
    last_status: str = None,
    current_user: dict = Depends(get_current_user)
):
    filters = {
        "project_id": project_id,
        "task_id": task_id,
        "status": status,
                "priority": priority,
        "assignee_id": assignee_id,
        "last_status": last_status,
    }

    test_cases = service.get_test_cases(current_user, filters)

    visible_test_cases = [
        test_case
        for test_case in test_cases
        if can_view_test_case(current_user, test_case)
    ]

    return {
        "success": True,
        "data": visible_test_cases
    }


@router.get("/{test_case_id}")
def get_test_case(
    test_case_id: str,
    current_user: dict = Depends(get_current_user)
):
    test_case = service.get_test_case_by_id(test_case_id)

    if test_case is None:
        raise HTTPException(status_code=404, detail="Test case not found")

    if not can_view_test_case(current_user, test_case):
        raise HTTPException(
            status_code=403,
            detail="You do not have access to this test case"
        )

    return {
        "success": True,
        "data": test_case
    }


@router.patch("/{test_case_id}")
def update_test_case(
    test_case_id: str,
    test_case_data: TestCaseUpdate,
    current_user: dict = Depends(get_current_user)
):
    test_case = service.get_test_case_by_id(test_case_id)

    if test_case is None:
        raise HTTPException(status_code=404, detail="Test case not found")

    project = service.get_project_by_id(test_case["project_id"])

    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")

    if not can_manage_test_cases(current_user, project):
        raise HTTPException(
            status_code=403,
            detail="You are not allowed to update this test case"
        )

    update_data = test_case_data.model_dump(
        exclude_unset=True,
        mode="json"
    )
    assignee_id = update_data.get("assignee_id")

    if assignee_id and assignee_id not in project.get("member_ids", []):
        raise HTTPException(
            status_code=400,
            detail="Assignee must be a member of the project"
        )
    updated_test_case = service.update_test_case(
        test_case_id,
        update_data
    )

    return {
        "success": True,
        "message": "Test case updated successfully",
        "data": updated_test_case
    }


@router.delete("/{test_case_id}")
def delete_test_case(
    test_case_id: str,
    current_user: dict = Depends(get_current_user)
):
    test_case = service.get_test_case_by_id(test_case_id)

    if test_case is None:
        raise HTTPException(status_code=404, detail="Test case not found")

    project = service.get_project_by_id(test_case["project_id"])

    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")

    if not can_manage_test_cases(current_user, project):
        raise HTTPException(
            status_code=403,
            detail="You are not allowed to delete this test case"
        )

    service.delete_test_case(test_case_id)

    return {
        "success": True,
        "message": "Test case deleted successfully"
    }
