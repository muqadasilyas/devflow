
from fastapi import FastAPI, Depends
from fastapi.security import HTTPBearer
from fastapi import Request
from fastapi.responses import JSONResponse
from app.shared.exceptions import DevFlowException
from app.middleware.auth import get_current_user

from app.modules.project.router import router as projects_router
from app.modules.tasks.router import router as tasks_router
from app.modules.test_cases.router import router as test_cases_router
from app.modules.users.router import router as users_router
security = HTTPBearer()
app = FastAPI(
    title="DevFlow API",
    description="Backend for DevFlow",
    version="1.0.0"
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
app.include_router(users_router)
app.include_router(projects_router)
app.include_router(tasks_router)
app.include_router(test_cases_router)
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
