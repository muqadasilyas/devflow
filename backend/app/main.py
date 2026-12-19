from fastapi import FastAPI, Depends
from fastapi.security import HTTPBearer
from fastapi import Request
from fastapi.middleware.cors import CORSMiddleware
import os
from fastapi.responses import JSONResponse
from app.shared.exceptions import DevFlowException
from app.middleware.auth import get_current_user

from app.modules.activities.router import router as activities_router
from app.modules.notifications.router import router as notifications_router
from app.modules.invitations.router import router as invitations_router
from app.modules.reports.router import router as reports_router
from app.modules.project.router import router as projects_router
from app.modules.tasks.router import router as tasks_router
from app.modules.test_cases.router import router as test_cases_router
from app.modules.users.router import router as users_router
from app.modules.team.router import router as team_router
from app.modules.test_runs.router import (
    router as test_runs_router,
    executions_router
)
from app.modules.defects.router import router as defects_router
from app.modules.activities.router import router as activities_router
security = HTTPBearer()

app = FastAPI(
    title="DevFlow API",
    description="Backend for DevFlow",
    version="1.0.0"
)

origins = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(DevFlowException)
async def devflow_exception_handler(
    request: Request,
    exc: DevFlowException
):
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "success": False,
            "message": exc.message,
            "error_code": exc.error_code
        }
    )

app.include_router(activities_router)
app.include_router(notifications_router)
app.include_router(invitations_router)
app.include_router(reports_router)
app.include_router(users_router)
app.include_router(projects_router)
app.include_router(tasks_router)
app.include_router(test_cases_router)
app.include_router(team_router)
app.include_router(defects_router)
app.include_router(test_runs_router)
app.include_router(executions_router)
app.include_router(activities_router)
@app.get("/")
def home():
    return {"message": "DevFlow API is running"}


@app.get("/api/protected")
def protected_route(current_user: dict = Depends(get_current_user)):
    return {
        "message": "Authentication successful!",
        "uid": current_user["uid"],
        "email": current_user.get("email")
    }