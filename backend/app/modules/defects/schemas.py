from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field, model_validator


class Level(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class DefectStatus(str, Enum):
    OPEN = "open"
    IN_PROGRESS = "in_progress"
    RESOLVED = "resolved"
    CLOSED = "closed"


class DefectCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=120)
    description: str = Field(default="", max_length=1000)
    project_id: str = Field(..., min_length=1)
    severity: Level
    priority: Level = Level.MEDIUM
    steps_to_reproduce: str = Field(default="", max_length=2000)
    assignee_id: Optional[str] = Field(default=None, min_length=1)  # empty = auto-assign
    test_case_id: Optional[str] = Field(default=None, min_length=1)
    test_run_id: Optional[str] = Field(default=None, min_length=1)
    task_id: Optional[str] = Field(default=None, min_length=1)


class DefectUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=120)
    description: Optional[str] = Field(default=None, max_length=1000)
    severity: Optional[Level] = None
    priority: Optional[Level] = None
    status: Optional[DefectStatus] = None
    steps_to_reproduce: Optional[str] = Field(default=None, max_length=2000)
    assignee_id: Optional[str] = Field(default=None, min_length=1)
    test_case_id: Optional[str] = Field(default=None, min_length=1)
    test_run_id: Optional[str] = Field(default=None, min_length=1)
    task_id: Optional[str] = Field(default=None, min_length=1)

    @model_validator(mode="after")
    def at_least_one_field(self):
        if all(value is None for value in self.model_dump().values()):
            raise ValueError("Provide at least one field to update")
        return self