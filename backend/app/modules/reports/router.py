
from fastapi import APIRouter, Depends

from app.middleware.auth import get_current_user
from app.modules.reports.service import (
    get_project_analytics
)


router = APIRouter(
    prefix="/api/analytics",
    tags=["Reports & Analytics"]
)


@router.get("/reports")
def get_reports(
    project_id: str,
    current_user: dict = Depends(get_current_user)
):
    report = get_project_analytics(project_id, current_user)

    return {
        "success": True,
        "message": "Project analytics retrieved successfully",
        "data": report
    }
