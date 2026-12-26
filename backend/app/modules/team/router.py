from app.shared.exceptions import DevFlowException
from fastapi import APIRouter, Depends

from app.middleware.auth import get_current_user
from app.modules.team import service
from app.modules.team.schemas import TeamMemberUpdate
from app.shared.permissions import UserRole, require_roles


router = APIRouter(
    prefix="/api/team",
    tags=["Team"]
)


@router.get("/members")
def get_team_members(
    search: str = None,
    role: str = None,
    current_user: dict = Depends(get_current_user)
):
    members = service.get_team_members(current_user, search, role)

    return {"success": True, "data": members}


@router.patch("/members/{user_id}")
def update_team_member(
    user_id: str,
    member_data: TeamMemberUpdate,
    current_user: dict = Depends(require_roles(UserRole.PROJECT_MANAGER))
):
    try:
        member = service.update_team_member(
            current_user["uid"],
            user_id,
            member_data.model_dump(exclude_none=True, mode="json")
        )
    except service.TeamError as error:
        raise DevFlowException(error.message, error.status_code)

    return {
        "success": True,
        "message": "Team member updated successfully",
        "data": member
    }


@router.delete("/members/{user_id}")
def remove_team_member(
    user_id: str,
    current_user: dict = Depends(require_roles(UserRole.PROJECT_MANAGER))
):
    try:
        project_ids = service.remove_team_member(current_user["uid"], user_id)
    except service.TeamError as error:
        raise DevFlowException(error.message, error.status_code)

    return {
        "success": True,
        "message": "Member removed from your projects",
        "data": {"project_ids": project_ids}
    }