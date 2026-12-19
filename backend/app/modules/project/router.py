from fastapi import APIRouter, Depends, HTTPException, status
from app.modules.activities.service import get_user_name, record_activity
from app.middleware.auth import get_current_user
from app.modules.notifications.service import notify
from app.modules.project.schemas import (
    ProjectCreate,
    ProjectMemberAdd,
    ProjectUpdate
)
from app.shared.permissions import UserRole, require_roles
from app.modules.project import service


router = APIRouter(
    prefix="/api/projects",
    tags=["Projects"]
)


@router.post("", status_code=status.HTTP_201_CREATED)
def create_project(
    project_data: ProjectCreate,
    current_user: dict = Depends(require_roles(UserRole.PROJECT_MANAGER))
):
    if not service.all_users_exist(project_data.member_ids):
        raise HTTPException(status_code=400, detail="Unknown member ID")

    project = service.create_project(
        project_data.model_dump(mode="json"),
        current_user
    )
    record_activity(
        project["id"], current_user, "project", "created project",
        project["name"], project["id"]
    )
    return {
        "success": True,
        "message": "Project created successfully",
        "data": project
    }


@router.get("")
def get_projects(
    current_user: dict = Depends(get_current_user)
):
    projects = service.get_projects(current_user)

    return {
        "success": True,
        "data": projects
    }


@router.get("/{project_id}")
def get_project(
    project_id: str,
    current_user: dict = Depends(get_current_user)
):
    project = service.get_project_by_id(project_id)

    if project is None:
        raise HTTPException(
            status_code=404,
            detail="Project not found"
        )

    if current_user["uid"] not in project.get("member_ids", []):
        raise HTTPException(
            status_code=403,
            detail="You do not have access to this project"
        )

    return {
        "success": True,
        "data": project
    }


@router.patch("/{project_id}")
def update_project(
    project_id: str,
    project_data: ProjectUpdate,
    current_user: dict = Depends(get_current_user)
):
    existing_project = service.get_project_by_id(project_id)

    if existing_project is None:
        raise HTTPException(
            status_code=404,
            detail="Project not found"
        )

    if existing_project["manager_id"] != current_user["uid"]:
        raise HTTPException(
            status_code=403,
            detail="Only the project manager can update this project"
        )

    update_data = project_data.model_dump(
        exclude_unset=True,
        mode="json"
    )

    manager_id = update_data.get("manager_id") or existing_project["manager_id"]
    member_ids = update_data.get("member_ids")

    if member_ids is not None:
        if not service.all_users_exist(member_ids):
            raise HTTPException(status_code=400, detail="Unknown member ID")

        update_data["member_ids"] = list(dict.fromkeys([manager_id, *member_ids]))

    elif manager_id not in existing_project.get("member_ids", []):
        raise HTTPException(
            status_code=400,
            detail="The new manager must be a project member"
        )

    project = service.update_project(project_id, update_data)

    return {
        "success": True,
        "message": "Project updated successfully",
        "data": project
    }


def _get_project_or_404(project_id: str):
    project = service.get_project_by_id(project_id)

    if project is None:
        raise HTTPException(
            status_code=404,
            detail="Project not found"
        )

    return project


def _require_manager(project: dict, current_user: dict):
    if project["manager_id"] != current_user["uid"]:
        raise HTTPException(
            status_code=403,
            detail="Only the project manager can manage members"
        )


@router.get("/{project_id}/members")
def get_project_members(
    project_id: str,
    current_user: dict = Depends(get_current_user)
):
    project = _get_project_or_404(project_id)

    if current_user["uid"] not in project.get("member_ids", []):
        raise HTTPException(
            status_code=403,
            detail="You do not have access to this project"
        )

    return {
        "success": True,
        "data": service.get_members(project)
    }


@router.post(
    "/{project_id}/members",
    status_code=status.HTTP_201_CREATED
)
def add_project_member(
    project_id: str,
    member_data: ProjectMemberAdd,
    current_user: dict = Depends(get_current_user)
):
    project = _get_project_or_404(project_id)
    _require_manager(project, current_user)

    user = service.find_user_by_email(member_data.email)

    if user is None:
        raise HTTPException(
            status_code=404,
            detail="No user found with that email. They need to sign up first."
        )

    if user["uid"] in project.get("member_ids", []):
        raise HTTPException(
            status_code=409,
            detail="This user is already a member of the project"
        )

    service.add_member(project_id, user["uid"])
    record_activity(
        project_id, current_user, "team", "added member",
        user.get("full_name") or user["email"], user["uid"]
    )
    notify(
        user["uid"], "project_update", "You were added to a project",
        project["name"], f"/projects/{project_id}"
    )
    return {
        "success": True,
        "message": "Member added successfully",
        "data": service._public_member(
            user["uid"],
            user,
            project["manager_id"]
        )
    }


@router.delete("/{project_id}/members/{user_id}")
def remove_project_member(
    project_id: str,
    user_id: str,
    current_user: dict = Depends(get_current_user)
):
    project = _get_project_or_404(project_id)
    _require_manager(project, current_user)

    if user_id == project["manager_id"]:
        raise HTTPException(
            status_code=400,
            detail="The project manager cannot be removed"
        )

    if user_id not in project.get("member_ids", []):
        raise HTTPException(
            status_code=404,
            detail="This user is not a member of the project"
        )

    service.remove_member(project_id, user_id)
    record_activity(
        project_id, current_user, "team", "removed member",
        get_user_name(user_id), user_id
    )
    notify(
        user_id, "project_update", "You were removed from a project",
        project["name"]
    )
    return {
        "success": True,
        "message": "Member removed successfully"
    }

@router.delete("/{project_id}")
def delete_project(
    project_id: str,
    current_user: dict = Depends(get_current_user)
):
    project = _get_project_or_404(project_id)

    if project["manager_id"] != current_user["uid"]:
        raise HTTPException(
            status_code=403,
            detail="Only the project manager can delete this project"
        )

    service.delete_project(project_id)

    return {"success": True, "message": "Project deleted successfully"}