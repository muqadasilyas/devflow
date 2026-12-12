
from datetime import datetime, timezone


def get_current_timestamp():
    return datetime.now(timezone.utc)


def add_timestamps(data: dict, is_new: bool = True):
    timestamp = get_current_timestamp()

    if is_new:
        data["created_at"] = timestamp

    data["updated_at"] = timestamp

    return data
