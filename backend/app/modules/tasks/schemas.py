
from datetime import date
from enum import Enum
from typing import Optional, Annotated

from pydantic import BaseModel, Field, StringConstraints


class TaskStatus(str, Enum):
    BACKLOG = "backlog"
    TO_DO = "to_do"
    IN_PROGRESS = "in_progress"
    IN_REVIEW = "in_review"
    DONE = "done"


class TaskPriority(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


TaskTitle = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True,
        min_length=1,
        max_length=100
    )
]

TaskDescription = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True,
        min_length=1,
        max_length=260
    )
]


class TaskCreate(BaseModel):
    title: TaskTitle
    description: TaskDescription
    project_id: str = Field(..., min_length=1)
    assignee_id: str = Field(..., min_length=1)
    priority: TaskPriority
    due_date: Optional[date] = None
    status: TaskStatus = TaskStatus.TO_DO
    labels: list[str] = Field(default_factory=list)


class TaskUpdate(BaseModel):
    title: Optional[TaskTitle] = None
    description: Optional[TaskDescription] = None
    assignee_id: Optional[str] = Field(default=None, min_length=1)
    priority: Optional[TaskPriority] = None
    due_date: Optional[date] = None
    labels: Optional[list[str]] = None


class TaskStatusUpdate(BaseModel):
    status: TaskStatus
