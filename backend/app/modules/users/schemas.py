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

class ActivityStatus(str, Enum):
    ONLINE = "online"
    AWAY = "away"
    OFFLINE = "offline"


class NotificationPreferences(BaseModel):
    task_assignments: bool = True
    project_updates: bool = True
    deadlines: bool = True
    test_results: bool = True
    defect_updates: bool = True
    email_digest: bool = False
class UserProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(
        default=None,
        min_length=2,
        max_length=100
    )
    photo_url: Optional[HttpUrl] = None
    title: Optional[str] = Field(default=None, max_length=100)
    avatar_color: Optional[str] = Field(default=None, pattern=r"^#[0-9a-fA-F]{6}$")
    activity_status: Optional[ActivityStatus] = None
    notification_preferences: Optional[NotificationPreferences] = None