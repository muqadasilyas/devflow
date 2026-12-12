
from enum import Enum
from fastapi import Depends, HTTPException
from app.middleware.auth import get_current_user


class UserRole(str, Enum):
    PROJECT_MANAGER = "project_manager"
    DEVELOPER = "developer"
    QA_ENGINEER = "qa_engineer"




def require_roles(*allowed_roles: UserRole):
    def role_checker(
        current_user: dict = Depends(get_current_user)
    ):
        user_role = current_user.get("role")

        if user_role not in [role.value for role in allowed_roles]:
            raise HTTPException(
                status_code=403,
                detail="You do not have permission to perform this action"
            )

        return current_user

    return role_checker
