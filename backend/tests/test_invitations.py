
from datetime import datetime, timedelta, timezone

import pytest

from app.modules.invitations import service as invitation_service
from tests.fake_firestore import FakeFirestore


@pytest.fixture
def fake_db(monkeypatch):
    db = FakeFirestore(
        projects={
            "project-1": {
                "manager_id": "user-1",
                "member_ids": ["user-1", "user-2"]
            }
        },
        invitations={
            "invitation-1": {
                "email": "member@example.com",
                "role": "member",
                "project_id": "project-1",
                "invited_by": "user-1",
                "status": "pending",
                "expires_at": datetime.now(timezone.utc) + timedelta(days=7)
            }
        }
    )

    monkeypatch.setattr(invitation_service, "db", db)
    return db


def test_create_invitation_success(fake_db):
    result = invitation_service.create_invitation(
        email="  NEW@example.com ",
        role="developer",
        project_id="project-1",
        invited_by="user-1"
    )

    assert result["email"] == "new@example.com"
    assert result["role"] == "developer"
    assert result["project_id"] == "project-1"
    assert result["status"] == "pending"
    assert result["id"] is not None


def test_create_invitation_invalid_role(fake_db):
    with pytest.raises(invitation_service.InvitationError) as error:
        invitation_service.create_invitation(
            "new@example.com",
            "admin",
            "project-1",
            "user-1"
        )

    assert error.value.status_code == 400


def test_create_invitation_only_manager(fake_db):
    with pytest.raises(invitation_service.InvitationError) as error:
        invitation_service.create_invitation(
            "new@example.com",
            "member",
            "project-1",
            "user-2"
        )

    assert error.value.status_code == 403


def test_create_invitation_project_not_found(fake_db):
    with pytest.raises(invitation_service.InvitationError) as error:
        invitation_service.create_invitation(
            "new@example.com",
            "member",
            "missing-project",
            "user-1"
        )

    assert error.value.status_code == 404


def test_create_duplicate_pending_invitation(fake_db):
    with pytest.raises(invitation_service.InvitationError) as error:
        invitation_service.create_invitation(
            "member@example.com",
            "member",
            "project-1",
            "user-1"
        )

    assert error.value.status_code == 409


def test_get_invitations_sent_and_received(fake_db):
    result = invitation_service.get_invitations(
        user_id="user-1",
        user_email="member@example.com"
    )

    assert len(result) == 1
    assert result[0]["id"] == "invitation-1"
    assert result[0]["email"] == "member@example.com"


def test_accept_invitation_success(fake_db):
    result = invitation_service.accept_invitation(
        invitation_id="invitation-1",
        user_id="user-3",
        user_email="member@example.com"
    )

    assert result["status"] == "accepted"
    assert result["project_id"] == "project-1"

    project = fake_db.collection("projects").document("project-1").get()
    assert "user-3" in project.to_dict()["member_ids"]

    invitation = fake_db.collection("invitations").document("invitation-1").get()
    assert invitation.to_dict()["status"] == "accepted"


def test_accept_invitation_wrong_email(fake_db):
    with pytest.raises(invitation_service.InvitationError) as error:
        invitation_service.accept_invitation(
            "invitation-1",
            "user-3",
            "wrong@example.com"
        )

    assert error.value.status_code == 403


def test_accept_expired_invitation(fake_db):
    fake_db.collection("invitations").document(
        "invitation-1"
    ).update({
        "expires_at": datetime.now(timezone.utc) - timedelta(days=1)
    })

    with pytest.raises(invitation_service.InvitationError) as error:
        invitation_service.accept_invitation(
            "invitation-1",
            "user-3",
            "member@example.com"
        )

    assert error.value.status_code == 400

    invitation = fake_db.collection("invitations").document(
        "invitation-1"
    ).get()

    assert invitation.to_dict()["status"] == "expired"


def test_reject_invitation_success(fake_db):
    result = invitation_service.reject_invitation(
        "invitation-1",
        "member@example.com"
    )

    assert result["status"] == "rejected"

    invitation = fake_db.collection("invitations").document(
        "invitation-1"
    ).get()

    assert invitation.to_dict()["status"] == "rejected"


def test_accept_missing_invitation(fake_db):
    with pytest.raises(invitation_service.InvitationError) as error:
        invitation_service.accept_invitation(
            "missing-id",
            "user-3",
            "member@example.com"
        )

    assert error.value.status_code == 404


def test_reject_already_accepted_invitation(fake_db):
    fake_db.collection("invitations").document(
        "invitation-1"
    ).update({"status": "accepted"})

    with pytest.raises(invitation_service.InvitationError) as error:
        invitation_service.reject_invitation(
            "invitation-1",
            "member@example.com"
        )

    assert error.value.status_code == 400
