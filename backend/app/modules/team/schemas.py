from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field, model_validator


class TeamRole(str, Enum):
    PROJECT_MANAGER = "project_manager"
    DEVELOPER = "developer"
    QA_ENGINEER = "qa_engineer"


class TeamMemberUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=100)
    role: Optional[TeamRole] = None
    project_ids: Optional[list[str]] = None

    @model_validator(mode="after")
    def at_least_one_field(self):
        if self.title is None and self.role is None and self.project_ids is None:
            raise ValueError("Provide at least one field to update")
        return self