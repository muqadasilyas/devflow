from datetime import date
from app.modules.activities.service import record_activity
from app.core.firebase import db
from app.shared.firestore_utils import add_timestamps, get_current_timestamp
from app.modules.notifications.service import notify


DEFECTS_COLLECTION = "defects"
PROJECTS_COLLECTION = "projects"
USERS_COLLECTION = "users"
TASKS_COLLECTION = "tasks"
TEST_CASES_COLLECTION = "test_cases"
TEST_RUNS_COLLECTION = "test_runs"
REWARDS_COLLECTION = "reward_points"

# ---- Workload and reward settings (change here) ----
TASK_WEIGHTS = {"low": 1, "medium": 2, "high": 3, "critical": 4}
DEFECT_WEIGHTS = {"low": 1, "medium": 2, "high": 3, "critical": 5}
OVERDUE_PENALTY = 2
OVERLOAD_THRESHOLD = 15          # workload score that counts as "at full capacity"
OVERLOAD_BONUS = 5               # points for taking a bug while at full capacity
FIX_POINTS = {"low": 2, "medium": 4, "high": 6, "critical": 10}
OVERLOAD_MULTIPLIER = 1.5        # fix points when the bug was assigned while overloaded
SPEED_BONUS = 2                  # fixed within SPEED_HOURS of being assigned
SPEED_HOURS = 48


class DefectError(Exception):
    def __init__(self, message: str, status_code: int):
        self.message = message
        self.status_code = status_code
        super().__init__(message)


# ------------------------------------------------------------------ helpers

def _get_project(project_id: str, current_user: dict, must_edit: bool = False):
    document = db.collection(PROJECTS_COLLECTION).document(project_id).get()

    if not document.exists:
        raise DefectError("Project not found", 404)

    project = {"id": document.id, **document.to_dict()}

    if current_user["uid"] not in project.get("member_ids", []):
        raise DefectError("You do not have access to this project", 403)

    if must_edit and not _is_editor(project, current_user):
        raise DefectError(
            "Only the project manager or a QA engineer can do this", 403
        )

    return project


def _is_editor(project: dict, current_user: dict):
    return (
        project["manager_id"] == current_user["uid"]
        or current_user.get("role") == "qa_engineer"
    )


def _load_defect(defect_id: str):
    document = db.collection(DEFECTS_COLLECTION).document(defect_id).get()

    if not document.exists:
        raise DefectError("Defect not found", 404)

    return {"id": document.id, **document.to_dict()}


def _check_links(project_id: str, data: dict):
    links = {
        "test_case_id": TEST_CASES_COLLECTION,
        "test_run_id": TEST_RUNS_COLLECTION,
        "task_id": TASKS_COLLECTION,
    }

    for field, collection in links.items():
        if data.get(field):
            document = db.collection(collection).document(data[field]).get()

            if not document.exists or document.to_dict().get("project_id") != project_id:
                raise DefectError(f"{field} does not belong to this project", 400)


def _check_assignee(project: dict, user_id: str):
    document = db.collection(USERS_COLLECTION).document(user_id).get()

    if (
        user_id not in project.get("member_ids", [])
        or not document.exists
        or document.to_dict().get("role") != "developer"
    ):
        raise DefectError("Assignee must be a developer on this project", 400)


# ----------------------------------------------------------------- workload

def calculate_workload(user_id: str):
    """How busy a person is, from their open tasks and defects."""

    today = date.today().isoformat()
    open_tasks = overdue = score = 0

    for task in db.collection(TASKS_COLLECTION).where(
        "assignee_id", "==", user_id
    ).stream():
        data = task.to_dict()

        if data.get("status") == "done":
            continue

        open_tasks += 1
        score += TASK_WEIGHTS.get(data.get("priority"), 2)

        if data.get("due_date") and data["due_date"] < today:
            overdue += 1
            score += OVERDUE_PENALTY

    open_defects = 0

    for defect in db.collection(DEFECTS_COLLECTION).where(
        "assignee_id", "==", user_id
    ).stream():
        data = defect.to_dict()

        if data.get("status") in ("open", "in_progress"):
            open_defects += 1
            score += DEFECT_WEIGHTS.get(data.get("severity"), 2)

    return {
        "score": score,
        "open_tasks": open_tasks,
        "open_defects": open_defects,
        "overdue_tasks": overdue,
        "overloaded": score >= OVERLOAD_THRESHOLD,
    }


def _developers_with_workload(project: dict):
    developers = []

    for user_id in project.get("member_ids", []):
        document = db.collection(USERS_COLLECTION).document(user_id).get()

        if document.exists and document.to_dict().get("role") == "developer":
            developers.append({
                "user_id": user_id,
                "full_name": document.to_dict().get("full_name"),
                **calculate_workload(user_id),
            })

    return developers


def _pick_assignee(project: dict):
    """The developer with the lowest workload (ties: fewer open items)."""

    developers = _developers_with_workload(project)

    if not developers:
        return None

    return min(
        developers,
        key=lambda d: (d["score"], d["open_tasks"] + d["open_defects"], d["user_id"])
    )


def get_workload(project_id: str, current_user: dict):
    project = _get_project(project_id, current_user)

    return sorted(_developers_with_workload(project), key=lambda d: d["score"])


# ------------------------------------------------------------------ rewards

def _award(user_id: str, project_id: str, defect_id: str, points: int, reason: str):
    db.collection(REWARDS_COLLECTION).document().set(add_timestamps({
        "user_id": user_id,
        "project_id": project_id,
        "defect_id": defect_id,
        "points": points,
        "reason": reason,
    }))
    notify(user_id, "reward", f"You earned {points} points", reason, "/defects")

def _assign(defect_id: str, project_id: str, user_id: str, workload: dict, auto: bool):
    """Fields to store when a defect is assigned. Awards the busy-developer bonus."""

    overloaded = workload["score"] >= OVERLOAD_THRESHOLD

    if overloaded:
        _award(
            user_id, project_id, defect_id, OVERLOAD_BONUS,
            "Took on a bug while at full capacity"
        )

    return {
        "assignee_id": user_id,
        "assigned_at": get_current_timestamp(),
        "auto_assigned": auto,
        "assigned_while_overloaded": overloaded,
    }


def _pay_fix_reward(defect: dict, now):
    """Points for resolving a bug. Paid once per defect."""

    points = FIX_POINTS[defect["severity"]]
    reasons = [f"Resolved a {defect['severity']} bug"]

    if defect.get("assigned_while_overloaded"):
        points = round(points * OVERLOAD_MULTIPLIER)
        reasons.append("assigned while at full capacity")

    assigned_at = defect.get("assigned_at")

    if assigned_at and (now - assigned_at).total_seconds() <= SPEED_HOURS * 3600:
        points += SPEED_BONUS
        reasons.append(f"fixed within {SPEED_HOURS} hours")

    _award(
        defect["assignee_id"], defect["project_id"], defect["id"],
        points, ", ".join(reasons)
    )


# ------------------------------------------------------------------ defects

def create_defect(defect_data: dict, current_user: dict):
    project = _get_project(defect_data["project_id"], current_user, must_edit=True)
    _check_links(project["id"], defect_data)

    reference = db.collection(DEFECTS_COLLECTION).document()
    defect = add_timestamps({
        "title": defect_data["title"],
        "description": defect_data.get("description", ""),
        "project_id": project["id"],
        "severity": defect_data["severity"],
        "priority": defect_data.get("priority", "medium"),
        "status": "open",
        "steps_to_reproduce": defect_data.get("steps_to_reproduce", ""),
        "reporter_id": current_user["uid"],
        "reported_at": get_current_timestamp(),
        "test_case_id": defect_data.get("test_case_id"),
        "test_run_id": defect_data.get("test_run_id"),
        "task_id": defect_data.get("task_id"),
        "assignee_id": None,
        "assigned_at": None,
        "auto_assigned": False,
        "assigned_while_overloaded": False,
        "resolved_at": None,
        "reward_paid": False,
    })

    chosen = defect_data.get("assignee_id")

    if chosen:
        _check_assignee(project, chosen)
        defect.update(_assign(reference.id, project["id"], chosen, calculate_workload(chosen), False))
    else:
        picked = _pick_assignee(project)

        if picked:
            defect.update(_assign(reference.id, project["id"], picked["user_id"], picked, True))

    reference.set(defect)

    record_activity(
        project["id"], current_user, "defect",
        "reported defect (assigned automatically)" if defect["auto_assigned"] else "reported defect",
        defect["title"], reference.id
    )

    assignee = defect.get("assignee_id")

    if assignee and assignee != current_user["uid"]:
        notify(
            assignee, "defect_reported", "Defect assigned to you",
            defect["title"] + (
                " (assigned automatically: you have the lowest workload)"
                if defect["auto_assigned"] else ""
            ),
            "/defects"
        )

    if (
        defect["severity"] == "critical"
        and project["manager_id"] not in (current_user["uid"], assignee)
    ):
        notify(
            project["manager_id"], "defect_reported", "Critical defect reported",
            defect["title"], "/defects"
        )

    return {"id": reference.id, **defect}

def get_defects(current_user: dict, project_id: str = None, filters: dict = None):
    if project_id:
        project_ids = [_get_project(project_id, current_user)["id"]]
    else:
        projects = db.collection(PROJECTS_COLLECTION).where(
            "member_ids", "array_contains", current_user["uid"]
        ).stream()
        project_ids = [p.id for p in projects]

    defects = []

    for pid in project_ids:
        documents = db.collection(DEFECTS_COLLECTION).where(
            "project_id", "==", pid
        ).stream()
        defects.extend({"id": d.id, **d.to_dict()} for d in documents)

    for field, value in (filters or {}).items():
        if value:
            defects = [d for d in defects if d.get(field) == value]

    return sorted(defects, key=lambda d: d["reported_at"], reverse=True)


def get_defect(defect_id: str, current_user: dict):
    defect = _load_defect(defect_id)
    _get_project(defect["project_id"], current_user)

    return defect


def update_defect(defect_id: str, update_data: dict, current_user: dict):
    defect = _load_defect(defect_id)
    project = _get_project(defect["project_id"], current_user)
    changes = {k: v for k, v in update_data.items() if v is not None}
    now = get_current_timestamp()

    if not _is_editor(project, current_user):
        # A developer may only move their own defect along (QA closes it).
        if (
            defect.get("assignee_id") != current_user["uid"]
            or set(changes) - {"status"}
            or changes.get("status") == "closed"
        ):
            raise DefectError(
                "Developers can only change the status of their own defects, "
                "and QA closes them",
                403
            )

    _check_links(project["id"], changes)

    if changes.get("assignee_id") and changes["assignee_id"] != defect.get("assignee_id"):
        _check_assignee(project, changes["assignee_id"])
        changes.update(_assign(
            defect_id, project["id"], changes["assignee_id"],
            calculate_workload(changes["assignee_id"]), False
        ))
    else:
        changes.pop("assignee_id", None)

    if changes.get("status") == "resolved" and defect["status"] != "resolved":
        changes["resolved_at"] = now

        merged = {**defect, **changes}

        if merged.get("assignee_id") and not defect.get("reward_paid"):
            _pay_fix_reward(merged, now)
            changes["reward_paid"] = True

    db.collection(DEFECTS_COLLECTION).document(defect_id).update(
        add_timestamps(changes, is_new=False)
    )

    if changes.get("status") and changes["status"] != defect["status"]:
        record_activity(
            project["id"], current_user, "defect",
            f"moved defect to {changes['status'].replace('_', ' ')}",
            defect["title"], defect_id
        )
        current_assignee = changes.get("assignee_id") or defect.get("assignee_id")
        new_status = changes["status"]

        if new_status == "resolved":
            # Ask QA to retest: the reporter, and the QA engineer of the linked test case.
            testers = {defect.get("reporter_id")}

            if defect.get("test_case_id"):
                case = db.collection(TEST_CASES_COLLECTION).document(defect["test_case_id"]).get()

                if case.exists:
                    testers.add((case.to_dict() or {}).get("assignee_id"))

            for person in testers - {None, current_user["uid"]}:
                notify(
                    person, "defect_status", "Defect ready for retest",
                    f"{defect['title']} was marked resolved. Please retest it, "
                    "then close it or reopen it if it still fails.",
                    "/defects"
                )
        else:
            reopened = defect["status"] == "resolved" and new_status in ("open", "in_progress")

            # Tell the reporter and the assignee, except the person who made the change.
            for person in {defect.get("reporter_id"), current_assignee} - {None, current_user["uid"]}:
                notify(
                    person, "defect_status",
                    "Defect reopened" if reopened else "Defect status changed",
                    f"{defect['title']} failed the retest and is open again"
                    if reopened else
                    f"{defect['title']} is now {new_status.replace('_', ' ')}",
                    "/defects"
                )

    if changes.get("assignee_id") and changes["assignee_id"] != defect.get("assignee_id"):
        record_activity(
            project["id"], current_user, "defect", "reassigned defect",
            defect["title"], defect_id
        )
        if changes["assignee_id"] != current_user["uid"]:
            notify(
                changes["assignee_id"], "defect_reported", "Defect assigned to you",
                defect["title"], "/defects"
            )

    return _load_defect(defect_id)


def delete_defect(defect_id: str, current_user: dict):
    defect = _load_defect(defect_id)
    project = _get_project(defect["project_id"], current_user)

    if project["manager_id"] != current_user["uid"]:
        raise DefectError("Only the project manager can delete defects", 403)

    db.collection(DEFECTS_COLLECTION).document(defect_id).delete()


def get_leaderboard(project_id: str, current_user: dict):
    project = _get_project(project_id, current_user)
    totals = {}

    for entry in db.collection(REWARDS_COLLECTION).where(
        "project_id", "==", project["id"]
    ).stream():
        data = entry.to_dict()
        totals[data["user_id"]] = totals.get(data["user_id"], 0) + data["points"]

    board = []

    for user_id, points in totals.items():
        user = db.collection(USERS_COLLECTION).document(user_id).get()
        board.append({
            "user_id": user_id,
            "full_name": user.to_dict().get("full_name") if user.exists else None,
            "points": points,
        })

    return sorted(board, key=lambda b: b["points"], reverse=True)