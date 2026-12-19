from enum import Enum


class ActivityKind(str, Enum):
    TASK = "task"
    TEST = "test"
    DEFECT = "defect"
    PROJECT = "project"
    TEAM = "team"