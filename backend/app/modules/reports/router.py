
from fastapi import APIRouter, Depends, HTTPException

from app.middleware.auth import get_current_user
from app.modules.reports.service import (
    AnalyticsError,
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
    try:
        report = get_project_analytics(project_id, current_user)

        return {
            "success": True,
            "message": "Project analytics retrieved successfully",
            "data": report
        }

    except AnalyticsError as error:
        raise HTTPException(
            status_code=error.status_code,
            detail=error.message
        )
