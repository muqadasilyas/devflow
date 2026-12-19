
from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class ActivityResponse(BaseModel):
    id: str
    actor_id: Optional[str] = None
    actor_name: Optional[str] = None
    detail: Optional[str] = None
    context: Optional[str] = None
    kind: Optional[str] = None
    project_id: str
    created_at: Optional[datetime] = None
