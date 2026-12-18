from fastapi import APIRouter, Depends, HTTPException, status

from app.middleware.auth import get_current_user
from app.modules.test_runs import service
from app.modules.test_runs.schemas import (
    ExecutionCreate,
    TestRunCreate,
    TestRunUpdate
)


router = APIRouter(
    prefix="/api/test-runs",
    tags=["Test Runs"]
)

executions_router = APIRouter(
    prefix="/api/test-cases",
    tags=["Test Runs"]
)


def _fail(error: service.TestRunError):
    raise HTTPException(status_code=error.status_code, detail=error.message)


@router.post("", status_code=status.HTTP_201_CREATED)
def create_test_run(
    run_data: TestRunCreate,
    current_user: dict = Depends(get_current_user)
):
    try:
        run = service.create_test_run(run_data.model_dump(mode="json"), current_user)
    except service.TestRunError as error:
        _fail(error)

    return {"success": True, "message": "Test run created successfully", "data": run}


@router.get("")
def get_test_runs(
    project_id: str = None,
    current_user: dict = Depends(get_current_user)
):
    try:
        runs = service.get_test_runs(current_user, project_id)
    except service.TestRunError as error:
        _fail(error)

    return {"success": True, "data": runs}


@router.get("/{run_id}")
def get_test_run(
    run_id: str,
    current_user: dict = Depends(get_current_user)
):
    try:
        run = service.get_test_run(run_id, current_user)
    except service.TestRunError as error:
        _fail(error)

    return {"success": True, "data": run}


@router.patch("/{run_id}")
def update_test_run(
    run_id: str,
    run_data: TestRunUpdate,
    current_user: dict = Depends(get_current_user)
):
    try:
        run = service.update_test_run(
            run_id, run_data.model_dump(mode="json"), current_user
        )
    except service.TestRunError as error:
        _fail(error)

    return {"success": True, "message": "Test run updated successfully", "data": run}


@router.delete("/{run_id}")
def delete_test_run(
    run_id: str,
    current_user: dict = Depends(get_current_user)
):
    try:
        service.delete_test_run(run_id, current_user)
    except service.TestRunError as error:
        _fail(error)

    return {"success": True, "message": "Test run deleted successfully"}


@router.put("/{run_id}/results/{test_case_id}")
def record_run_result(
    run_id: str,
    test_case_id: str,
    result_data: ExecutionCreate,
    current_user: dict = Depends(get_current_user)
):
    try:
        data = service.record_run_result(
            run_id, test_case_id, result_data.model_dump(mode="json"), current_user
        )
    except service.TestRunError as error:
        _fail(error)

    return {"success": True, "message": "Result saved successfully", "data": data}


@executions_router.post("/{test_case_id}/executions", status_code=status.HTTP_201_CREATED)
def execute_test_case(
    test_case_id: str,
    execution_data: ExecutionCreate,
    current_user: dict = Depends(get_current_user)
):
    try:
        execution = service.execute_test_case(
            test_case_id, execution_data.model_dump(mode="json"), current_user
        )
    except service.TestRunError as error:
        _fail(error)

    return {"success": True, "message": "Test case executed successfully", "data": execution}


@executions_router.get("/{test_case_id}/executions")
def get_executions(
    test_case_id: str,
    current_user: dict = Depends(get_current_user)
):
    try:
        executions = service.get_executions(test_case_id, current_user)
    except service.TestRunError as error:
        _fail(error)

    return {"success": True, "data": executions}