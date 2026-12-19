from fastapi import APIRouter, Depends, HTTPException

from app.middleware.auth import get_current_user
from app.modules.activities import service
from app.modules.activities.schemas import ActivityKind


router = APIRouter(
    prefix="/api/activities",
    tags=["Activities"]
)


@router.get("")
def get_activities(
    project_id: str = None,
    kind: ActivityKind = None,
    limit: int = service.DEFAULT_LIMIT,
    current_user: dict = Depends(get_current_user)
):
    try:
        activities = service.get_activities(
            current_user, project_id, kind.value if kind else None, limit
        )
    except service.ActivityError as error:
        raise HTTPException(status_code=error.status_code, detail=error.message)

    return {"success": True, "data": activities}