from app.shared.exceptions import DevFlowException

from fastapi import APIRouter, Depends
from app.modules.activities.service import record_activity
from app.middleware.auth import get_current_user
from app.modules.notifications.service import notify
from app.modules.tasks.schemas import (
    TaskCreate,
    TaskUpdate,
    TaskStatusUpdate,
)
from app.modules.tasks import service


router = APIRouter(
    prefix="/api/tasks",
    tags=["Tasks"]
)


@router.post("", status_code=201)
def create_task(
    task_data: TaskCreate,
    current_user: dict = Depends(get_current_user)
):
    task, error = service.create_task(
        task_data.model_dump(mode="json"),
        current_user
    )

    if error:
        if error == "Project not found":
            raise DevFlowException(error, 404)

        raise DevFlowException(error, 403)
    record_activity(
        task["project_id"], current_user, "task", "created task", task["title"], task["id"]
    )
    if task["assignee_id"] != current_user["uid"]:
        notify(
            task["assignee_id"], "task_assigned", "New task assigned to you",
            task["title"], "/tasks"
        )
    return {
        "success": True,
        "message": "Task created successfully",
        "data": task
    }


@router.get("")
def get_tasks(
    project_id: str = None,
    assignee_id: str = None,
    status: str = None,
    priority: str = None,
    current_user: dict = Depends(get_current_user)
):
    filters = {
        "project_id": project_id,
        "assignee_id": assignee_id,
        "status": status,
        "priority": priority,
    }

    tasks = service.get_tasks(current_user, filters)

    return {
        "success": True,
        "data": tasks
    }


@router.get("/{task_id}")
def get_task(
    task_id: str,
    current_user: dict = Depends(get_current_user)
):
    task = service.get_task_by_id(task_id)

    if task is None:
        raise DevFlowException("Task not found", 404)

    project = service.get_project_by_id(task["project_id"])

    if project is None:
        raise DevFlowException("Project not found", 404)

    if current_user["uid"] not in project.get("member_ids", []):
        raise DevFlowException("You do not have access to this task", 403)

    return {
        "success": True,
        "data": task
    }


@router.patch("/{task_id}")
def update_task(
    task_id: str,
    task_data: TaskUpdate,
    current_user: dict = Depends(get_current_user)
):
    existing_task = service.get_task_by_id(task_id)

    if existing_task is None:
        raise DevFlowException("Task not found", 404)

    project = service.get_project_by_id(existing_task["project_id"])

    if project is None:
        raise DevFlowException("Project not found", 404)

    if current_user["uid"] != project.get("manager_id"):
        raise DevFlowException("Only the project manager can update task details", 403)

    update_data = task_data.model_dump(
        exclude_unset=True,
        mode="json"
    )

    task = service.update_task(task_id, update_data)
    if task is None:
        raise DevFlowException("Assignee must be a member of the project", 400)
    new_assignee = update_data.get("assignee_id")

    if (
        new_assignee
        and new_assignee != existing_task.get("assignee_id")
        and new_assignee != current_user["uid"]
    ):
        notify(
            new_assignee, "task_assigned", "New task assigned to you",
            existing_task["title"], "/tasks"
        )
    return {
        "success": True,
        "message": "Task updated successfully",
        "data": task
    }


@router.patch("/{task_id}/status")
def update_task_status(
    task_id: str,
    task_data: TaskStatusUpdate,
    current_user: dict = Depends(get_current_user)
):
    existing_task = service.get_task_by_id(task_id)

    if existing_task is None:
        raise DevFlowException("Task not found", 404)

    project = service.get_project_by_id(existing_task["project_id"])

    if project is None:
        raise DevFlowException("Project not found", 404)

    user_id = current_user["uid"]

    if (
        user_id != project.get("manager_id")
        and user_id != existing_task.get("assignee_id")
    ):
        raise DevFlowException("Only the project manager or assigned user can update task status", 403)

    task = service.update_task_status(
        task_id,
        task_data.status.value
    )
    record_activity(
        existing_task["project_id"], current_user, "task",
        f"moved task to {task_data.status.value.replace('_', ' ')}",
        existing_task["title"], task_id
    )
    # Tell the manager when someone else moves a task.
    if project.get("manager_id") and project["manager_id"] != user_id:
        notify(
            project["manager_id"], "project_update", "Task status changed",
            f"{existing_task['title']} was moved to "
            f"{task_data.status.value.replace('_', ' ')}",
            "/tasks"
        )
    return {
        "success": True,
        "message": "Task status updated successfully",
        "data": task
    }
@router.delete("/{task_id}")
def delete_task(
    task_id: str,
    current_user: dict = Depends(get_current_user)
):
    task = service.get_task_by_id(task_id)

    if task is None:
        raise DevFlowException("Task not found", 404)

    project = service.get_project_by_id(task["project_id"])

    if project is None or project.get("manager_id") != current_user["uid"]:
        raise DevFlowException("Only the project manager can delete tasks", 403)

    service.delete_task(task_id)

    return {"success": True, "message": "Task deleted successfully"}