from datetime import datetime, timezone

from app.modules.defects import service as defects
from app.modules.test_runs import service as runs
from tests.fake_firestore import FakeFirestore


def test_fix_reward_is_paid_only_once(monkeypatch):
    fake = FakeFirestore()
    monkeypatch.setattr(defects, "db", fake)
    monkeypatch.setattr(defects, "notify", lambda *args: None)
    defect = {"id": "d1", "project_id": "p1", "assignee_id": "u1", "severity": "high"}

    now = datetime.now(timezone.utc)
    defects._pay_fix_reward(defect, now)
    defects._pay_fix_reward(defect, now)

    assert len(fake.collection("reward_points").stream()) == 1


def test_stale_read_does_not_erase_another_result(monkeypatch):
    run = {"name": "R", "project_id": "p1", "test_case_ids": ["c1", "c2"], "results": {}}
    fake = FakeFirestore(
        projects={"p1": {"manager_id": "m1", "member_ids": ["m1"]}},
        test_cases={"c1": {"title": "A"}, "c2": {"title": "B"}},
        test_runs={"r1": run},
    )
    monkeypatch.setattr(runs, "db", fake)
    monkeypatch.setattr(runs, "record_activity", lambda *args: None)
    # Both testers loaded the run before either of them saved.
    monkeypatch.setattr(runs, "_load_run", lambda run_id: {"id": "r1", **run, "results": {}})
    user = {"uid": "m1", "role": "project_manager"}

    runs.record_run_result("r1", "c1", {"status": "passed"}, user)
    runs.record_run_result("r1", "c2", {"status": "failed"}, user)

    saved = fake.collection("test_runs").document("r1").get().to_dict()
    assert set(saved["results"]) == {"c1", "c2"}
