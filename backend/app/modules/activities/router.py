from app.shared.exceptions import DevFlowException

from fastapi import APIRouter, Depends

from app.middleware.auth import get_current_user
from app.modules.activities.service import get_project_activities


router = APIRouter(
    prefix="/api/activities",
    tags=["Activities"]
)


@router.get("")
def get_activities(
    project_id: str,
    kind: str = None,
    limit: int = None,
    current_user: dict = Depends(get_current_user)
):
    activities = get_project_activities(project_id, current_user, kind, limit)

    if activities is None:
        raise DevFlowException("Project not found or access denied", 404)

    return {
        "success": True,
        "message": "Activities retrieved successfully",
        "data": activities
    }
