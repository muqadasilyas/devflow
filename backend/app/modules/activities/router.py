
from fastapi import APIRouter, Depends, HTTPException

from app.middleware.auth import get_current_user
from app.modules.activities.service import get_project_activities


router = APIRouter(
    prefix="/api/activities",
    tags=["Activities"]
)


@router.get("")
def get_activities(
    project_id: str,
    current_user: dict = Depends(get_current_user)
):
    activities = get_project_activities(project_id, current_user)

    if activities is None:
        raise HTTPException(
            status_code=404,
            detail="Project not found or access denied"
        )

    return {
        "success": True,
        "message": "Activities retrieved successfully",
        "data": activities
    }
