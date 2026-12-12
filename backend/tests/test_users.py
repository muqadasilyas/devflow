import pytest
from pydantic import ValidationError

from app.modules.users.schemas import (
    UserProfileCreate,
    UserProfileUpdate
)


def test_create_profile_with_valid_data():
    profile = UserProfileCreate(
        full_name="Muqadas Ilyas"
    )

    assert profile.full_name == "Muqadas Ilyas"
    assert profile.photo_url is None


def test_create_profile_with_short_name():
    with pytest.raises(ValidationError):
        UserProfileCreate(full_name="A")


def test_create_profile_with_long_name():
    with pytest.raises(ValidationError):
        UserProfileCreate(full_name="A" * 101)


def test_update_profile_with_valid_name():
    profile = UserProfileUpdate(
        full_name="New Name"
    )

    assert profile.full_name == "New Name"


def test_update_profile_with_short_name():
    with pytest.raises(ValidationError):
        UserProfileUpdate(full_name="A")