
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class InvitationCreate(BaseModel):
    email: str = Field(min_length=5, max_length=254)
    role: str = "member"
    project_id: str


class InvitationResponse(BaseModel):
    id: str
    email: str
    role: str
    project_id: str
    invited_by: str
    status: str
    expires_at: Optional[datetime] = None
