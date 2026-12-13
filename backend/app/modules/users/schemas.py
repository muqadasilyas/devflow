from enum import Enum
from pydantic import BaseModel, Field, HttpUrl
from typing import Optional


class SignupRole(str, Enum):
    PROJECT_MANAGER = "project_manager"
    DEVELOPER = "developer"
    QA_ENGINEER = "qa_engineer"


class UserProfileCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    photo_url: Optional[HttpUrl] = None
    role: SignupRole = SignupRole.DEVELOPER


class UserProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(
        default=None,
        min_length=2,
        max_length=100
    )
    photo_url: Optional[HttpUrl] = None