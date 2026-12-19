from fastapi import APIRouter, Depends, HTTPException, status

from app.middleware.auth import get_current_user
from app.modules.defects import service
from app.modules.defects.schemas import DefectCreate, DefectUpdate


router = APIRouter(
    prefix="/api/defects",
    tags=["Defects"]
)


def _fail(error: service.DefectError):
    raise HTTPException(status_code=error.status_code, detail=error.message)


@router.post("", status_code=status.HTTP_201_CREATED)
def create_defect(
    defect_data: DefectCreate,
    current_user: dict = Depends(get_current_user)
):
    try:
        defect = service.create_defect(defect_data.model_dump(mode="json"), current_user)
    except service.DefectError as error:
        _fail(error)

    return {"success": True, "message": "Defect created successfully", "data": defect}


@router.get("")
def get_defects(
    project_id: str = None,
    status: str = None,
    severity: str = None,
    assignee_id: str = None,
    current_user: dict = Depends(get_current_user)
):
    try:
        defects = service.get_defects(
            current_user,
            project_id,
            {"status": status, "severity": severity, "assignee_id": assignee_id}
        )
    except service.DefectError as error:
        _fail(error)

    return {"success": True, "data": defects}


@router.get("/workload")
def get_workload(
    project_id: str,
    current_user: dict = Depends(get_current_user)
):
    try:
        data = service.get_workload(project_id, current_user)
    except service.DefectError as error:
        _fail(error)

    return {"success": True, "data": data}


@router.get("/leaderboard")
def get_leaderboard(
    project_id: str,
    current_user: dict = Depends(get_current_user)
):
    try:
        data = service.get_leaderboard(project_id, current_user)
    except service.DefectError as error:
        _fail(error)

    return {"success": True, "data": data}


@router.get("/{defect_id}")
def get_defect(
    defect_id: str,
    current_user: dict = Depends(get_current_user)
):
    try:
        defect = service.get_defect(defect_id, current_user)
    except service.DefectError as error:
        _fail(error)

    return {"success": True, "data": defect}


@router.patch("/{defect_id}")
def update_defect(
    defect_id: str,
    defect_data: DefectUpdate,
    current_user: dict = Depends(get_current_user)
):
    try:
        defect = service.update_defect(
            defect_id, defect_data.model_dump(mode="json"), current_user
        )
    except service.DefectError as error:
        _fail(error)

    return {"success": True, "message": "Defect updated successfully", "data": defect}


@router.delete("/{defect_id}")
def delete_defect(
    defect_id: str,
    current_user: dict = Depends(get_current_user)
):
    try:
        service.delete_defect(defect_id, current_user)
    except service.DefectError as error:
        _fail(error)

    return {"success": True, "message": "Defect deleted successfully"}