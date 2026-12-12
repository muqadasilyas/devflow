
from fastapi import APIRouter, Depends, HTTPException, status

from app.middleware.auth import get_current_user
from app.modules.project.schemas import ProjectCreate, ProjectUpdate
from app.modules.project import service


router = APIRouter(
    prefix="/api/projects",
    tags=["Projects"]
)


@router.post("", status_code=status.HTTP_201_CREATED)
def create_project(
    project_data: ProjectCreate,
    current_user: dict = Depends(get_current_user)
):
    project = service.create_project(
        project_data.model_dump(),
        current_user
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

    project = service.update_project(project_id, update_data)

    return {
        "success": True,
        "message": "Project updated successfully",
        "data": project
    }
