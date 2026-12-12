from pydantic import BaseModel, Field, HttpUrl
from typing import Optional


class UserProfileCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    photo_url: Optional[HttpUrl] = None


class UserProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(
        default=None,
        min_length=2,
        max_length=100
    )
    photo_url: Optional[HttpUrl] = None