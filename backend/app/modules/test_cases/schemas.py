
from enum import Enum
from typing import Annotated

from pydantic import BaseModel, Field, StringConstraints


class TestCasePriority(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class TestCaseStatus(str, Enum):
    ACTIVE = "active"
    INACTIVE = "inactive"


TestCaseTitle = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1, max_length=100)
]

TestCaseDescription = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1, max_length=300)
]


class TestCaseCreate(BaseModel):
    project_id: str = Field(..., min_length=1)
    task_id: str = Field(..., min_length=1)
    title: TestCaseTitle
    description: TestCaseDescription
    preconditions: str = Field(default="", max_length=500)
    steps: list[str] = Field(..., min_length=1)
    expected_result: str = Field(..., min_length=1, max_length=500)
    priority: TestCasePriority


class TestCaseUpdate(BaseModel):
    title: TestCaseTitle | None = None
    description: TestCaseDescription | None = None
    preconditions: str | None = Field(default=None, max_length=500)
    steps: list[str] | None = Field(default=None, min_length=1)
    expected_result: str | None = Field(default=None, min_length=1, max_length=500)
    priority: TestCasePriority | None = None
    status: TestCaseStatus | None = None
