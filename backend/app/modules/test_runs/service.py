from datetime import date
from app.modules.activities.service import record_activity
from app.core.firebase import db
from app.shared.firestore_utils import add_timestamps, get_current_timestamp
from app.modules.notifications.service import notify


RUNS_COLLECTION = "test_runs"
EXECUTIONS_COLLECTION = "test_executions"
TEST_CASES_COLLECTION = "test_cases"
PROJECTS_COLLECTION = "projects"


class TestRunError(Exception):
    __test__ = False  # not a pytest class

    def __init__(self, message: str, status_code: int):
        self.message = message
        self.status_code = status_code
        super().__init__(message)


def _get_project(project_id: str, current_user: dict, must_execute: bool = False):
    """Load a project and check the user may see it (or run tests in it)."""

    document = db.collection(PROJECTS_COLLECTION).document(project_id).get()

    if not document.exists:
        raise TestRunError("Project not found", 404)

    project = {"id": document.id, **document.to_dict()}

    if current_user["uid"] not in project.get("member_ids", []):
        raise TestRunError("You do not have access to this project", 403)

    if must_execute and not (
        project["manager_id"] == current_user["uid"]
        or current_user.get("role") == "qa_engineer"
    ):
        raise TestRunError(
            "Only the project manager or a QA engineer can do this", 403
        )

    return project


def _check_test_cases(project_id: str, test_case_ids: list):
    for test_case_id in test_case_ids:
        document = db.collection(TEST_CASES_COLLECTION).document(test_case_id).get()

        if not document.exists or document.to_dict().get("project_id") != project_id:
            raise TestRunError(
                f"Test case {test_case_id} does not belong to this project", 400
            )


def _load_run(run_id: str):
    document = db.collection(RUNS_COLLECTION).document(run_id).get()

    if not document.exists:
        raise TestRunError("Test run not found", 404)

    return {"id": document.id, **document.to_dict()}


def _record_execution(project: dict, test_case_id: str, test_run_id, data: dict, current_user: dict):
    """Save one execution and update the test case's latest result."""

    executed_at = get_current_timestamp()

    execution = add_timestamps({
        "project_id": project["id"],
        "test_case_id": test_case_id,
        "test_run_id": test_run_id,
        "executed_by_id": current_user["uid"],
        "status": data["status"],
        "actual_result": data.get("actual_result", ""),
        "notes": data.get("notes", ""),
        "executed_at": executed_at,
    })

    reference = db.collection(EXECUTIONS_COLLECTION).document()
    reference.set(execution)

    case_ref = db.collection(TEST_CASES_COLLECTION).document(test_case_id)
    case_title = (case_ref.get().to_dict() or {}).get("title", "A test case")

    case_ref.update(
        add_timestamps({
            "last_status": data["status"],
            "actual_result": data.get("actual_result", ""),
            "last_executed_at": executed_at,
        }, is_new=False)
    )

    if data["status"] == "failed" and project["manager_id"] != current_user["uid"]:
        notify(
            project["manager_id"], "test_result", "Test failed",
            case_title, "/test-runs"
        )

    return {"id": reference.id, **execution}


def create_test_run(run_data: dict, current_user: dict):
    project = _get_project(run_data["project_id"], current_user, must_execute=True)
    test_case_ids = list(dict.fromkeys(run_data.get("test_case_ids", [])))

    _check_test_cases(project["id"], test_case_ids)

    run = add_timestamps({
        "name": run_data["name"],
        "project_id": project["id"],
        "executed_by_id": current_user["uid"],
        "execution_date": run_data.get("execution_date") or date.today().isoformat(),
        "test_case_ids": test_case_ids,
        "notes": run_data.get("notes", ""),
        "results": {},
    })

    reference = db.collection(RUNS_COLLECTION).document()
    reference = db.collection(RUNS_COLLECTION).document()
    reference.set(run)

    record_activity(
        project["id"], current_user, "test", "created test run", run["name"], reference.id
    )

    return {"id": reference.id, **run}


def get_test_runs(current_user: dict, project_id: str = None):
    if project_id:
        project_ids = [_get_project(project_id, current_user)["id"]]
    else:
        projects = db.collection(PROJECTS_COLLECTION).where(
            "member_ids", "array_contains", current_user["uid"]
        ).stream()
        project_ids = [p.id for p in projects]

    runs = []

    for pid in project_ids:
        documents = db.collection(RUNS_COLLECTION).where(
            "project_id", "==", pid
        ).stream()
        runs.extend({"id": d.id, **d.to_dict()} for d in documents)

    return sorted(runs, key=lambda r: r.get("execution_date", ""), reverse=True)


def get_test_run(run_id: str, current_user: dict):
    run = _load_run(run_id)
    _get_project(run["project_id"], current_user)

    return run


def update_test_run(run_id: str, update_data: dict, current_user: dict):
    run = _load_run(run_id)
    _get_project(run["project_id"], current_user, must_execute=True)

    changes = {k: v for k, v in update_data.items() if v is not None}

    if "test_case_ids" in changes:
        changes["test_case_ids"] = list(dict.fromkeys(changes["test_case_ids"]))
        _check_test_cases(run["project_id"], changes["test_case_ids"])

        # Removing a test case from a run also removes its result.
        changes["results"] = {
            case_id: result
            for case_id, result in run.get("results", {}).items()
            if case_id in changes["test_case_ids"]
        }

    db.collection(RUNS_COLLECTION).document(run_id).update(
        add_timestamps(changes, is_new=False)
    )

    return _load_run(run_id)


def delete_test_run(run_id: str, current_user: dict):
    """Delete a run. Its executions stay, so the history is preserved."""

    run = _load_run(run_id)
    _get_project(run["project_id"], current_user, must_execute=True)

    db.collection(RUNS_COLLECTION).document(run_id).delete()


def record_run_result(run_id: str, test_case_id: str, result_data: dict, current_user: dict):
    run = _load_run(run_id)
    project = _get_project(run["project_id"], current_user, must_execute=True)

    if test_case_id not in run.get("test_case_ids", []):
        raise TestRunError("This test case is not part of the run", 400)

    execution = _record_execution(project, test_case_id, run_id, result_data, current_user)

    results = run.get("results", {})
    results[test_case_id] = {
        "status": result_data["status"],
        "actual_result": result_data.get("actual_result", ""),
        "notes": result_data.get("notes", ""),
        "executed_at": execution["executed_at"],
    }

    db.collection(RUNS_COLLECTION).document(run_id).update(
        add_timestamps({"results": results}, is_new=False)
    )

    record_activity(
        project["id"], current_user, "test",
        f"marked a test case {result_data['status']} in test run", run["name"], run_id
    )

    return {"run": _load_run(run_id), "execution": execution}

def _load_test_case(test_case_id: str):
    document = db.collection(TEST_CASES_COLLECTION).document(test_case_id).get()

    if not document.exists:
        raise TestRunError("Test case not found", 404)

    return document.to_dict()


def execute_test_case(test_case_id: str, execution_data: dict, current_user: dict):
    """Execute a single test case outside of any run."""

    test_case = _load_test_case(test_case_id)
    project = _get_project(test_case["project_id"], current_user, must_execute=True)

    execution = _record_execution(project, test_case_id, None, execution_data, current_user)

    record_activity(
        project["id"], current_user, "test",
        f"marked a test case {execution_data['status']}",
        test_case.get("title", ""), test_case_id
    )

    return execution

def get_executions(test_case_id: str, current_user: dict):
    test_case = _load_test_case(test_case_id)
    _get_project(test_case["project_id"], current_user)

    documents = db.collection(EXECUTIONS_COLLECTION).where(
        "test_case_id", "==", test_case_id
    ).stream()

    executions = [{"id": d.id, **d.to_dict()} for d in documents]

    return sorted(executions, key=lambda e: e["executed_at"], reverse=True)