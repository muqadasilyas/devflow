"""Abstract data type for one developer's current workload."""


class Workload:
    """A running total of a developer's open work.

    Invariants: every count and the score are never negative, and
    overdue_tasks is never greater than open_tasks.
    Callers change it only through add_task() and add_defect().
    """

    TASK_WEIGHTS = {"low": 1, "medium": 2, "high": 3, "critical": 4}
    DEFECT_WEIGHTS = {"low": 1, "medium": 2, "high": 3, "critical": 5}
    OVERDUE_PENALTY = 2
    OVERLOAD_THRESHOLD = 15

    def __init__(self):
        """Postcondition: the workload is empty."""
        self._score = 0
        self._open_tasks = 0
        self._open_defects = 0
        self._overdue_tasks = 0

    def add_task(self, task: dict, today: str):
        """Count one task.

        Precondition: today is a date in YYYY-MM-DD form.
        Postcondition: a finished task changes nothing.
        """
        if task.get("status") == "done":
            return

        self._open_tasks += 1
        self._score += self.TASK_WEIGHTS.get(task.get("priority"), 2)

        if task.get("due_date") and task["due_date"] < today:
            self._overdue_tasks += 1
            self._score += self.OVERDUE_PENALTY

        self._check_invariants()

    def add_defect(self, defect: dict):
        """Count one defect.

        Postcondition: only open or in-progress defects are counted.
        """
        if defect.get("status") not in ("open", "in_progress"):
            return

        self._open_defects += 1
        self._score += self.DEFECT_WEIGHTS.get(defect.get("severity"), 2)
        self._check_invariants()

    @property
    def score(self) -> int:
        return self._score

    @property
    def overloaded(self) -> bool:
        return self._score >= self.OVERLOAD_THRESHOLD

    def to_dict(self) -> dict:
        return {
            "score": self._score,
            "open_tasks": self._open_tasks,
            "open_defects": self._open_defects,
            "overdue_tasks": self._overdue_tasks,
            "overloaded": self.overloaded,
        }

    def _check_invariants(self):
        if min(self._score, self._open_tasks, self._open_defects) < 0 \
                or self._overdue_tasks > self._open_tasks:
            raise ValueError("Workload invariant broken")