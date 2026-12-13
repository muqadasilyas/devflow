
from datetime import date
from enum import Enum
from typing import Optional, Annotated

from pydantic import BaseModel, Field, StringConstraints


class ProjectStatus(str, Enum):
    PLANNING = "planning"
    ACTIVE = "active"
    ON_HOLD = "on_hold"
    COMPLETED = "completed"


ProjectName = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True,
        min_length=1,
        max_length=70
    )
]

ProjectDescription = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True,
        min_length=1,
        max_length=220
    )
]


class ProjectPriority(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class Milestone(BaseModel):
    id: str = Field(..., min_length=1)
    title: str = Field(..., min_length=1, max_length=100)
    due_date: Optional[date] = None
    done: bool = False


class ProjectCreate(BaseModel):
    name: ProjectName
    description: ProjectDescription
    key: str = Field(default="", max_length=10)
    priority: ProjectPriority = ProjectPriority.MEDIUM
    budget: float = Field(default=0, ge=0)
    milestones: list[Milestone] = Field(default_factory=list)
    status: ProjectStatus = ProjectStatus.PLANNING
    start_date: Optional[date] = None
    due_date: Optional[date] = None
    member_ids: list[str] = Field(default_factory=list)


class ProjectUpdate(BaseModel):
    name: Optional[ProjectName] = None
    description: Optional[ProjectDescription] = None
    status: Optional[ProjectStatus] = None
    due_date: Optional[date] = None
    key: Optional[str] = Field(default=None, max_length=10)
    priority: Optional[ProjectPriority] = None
    budget: Optional[float] = Field(default=None, ge=0)
    milestones: Optional[list[Milestone]] = None
    start_date: Optional[date] = None
    member_ids: Optional[list[str]] = None
    manager_id: Optional[str] = Field(default=None, min_length=1)

MemberEmail = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True,
        to_lower=True,
        min_length=3,
        max_length=254,
        pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$",
        
    )
]


class ProjectMemberAdd(BaseModel):
    email: MemberEmail