from datetime import date
from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field, model_validator


class ResultStatus(str, Enum):
    PASSED = "passed"
    FAILED = "failed"
    BLOCKED = "blocked"


class TestRunCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    project_id: str = Field(..., min_length=1)
    execution_date: Optional[date] = None
    test_case_ids: list[str] = Field(default_factory=list)
    notes: str = Field(default="", max_length=500)


class TestRunUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    execution_date: Optional[date] = None
    test_case_ids: Optional[list[str]] = None
    notes: Optional[str] = Field(default=None, max_length=500)

    @model_validator(mode="after")
    def at_least_one_field(self):
        if all(value is None for value in self.model_dump().values()):
            raise ValueError("Provide at least one field to update")
        return self


class ExecutionCreate(BaseModel):
    status: ResultStatus
    actual_result: str = Field(default="", max_length=1000)
    notes: str = Field(default="", max_length=500)