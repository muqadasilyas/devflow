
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


class ProjectCreate(BaseModel):
    name: ProjectName
    description: ProjectDescription


class ProjectUpdate(BaseModel):
    name: Optional[ProjectName] = None
    description: Optional[ProjectDescription] = None
    status: Optional[ProjectStatus] = None
    due_date: Optional[date] = None

MemberEmail = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True,
        to_lower=True,
        min_length=3,
        max_length=254,
        pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$"
    )
]


class ProjectMemberAdd(BaseModel):
    email: MemberEmail