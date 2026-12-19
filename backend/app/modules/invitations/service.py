
from datetime import datetime, timedelta, timezone

from app.core.firebase import db


COLLECTION = "invitations"
PROJECTS = "projects"


class InvitationError(Exception):
    def __init__(self, message: str, status_code: int):
        self.message = message
        self.status_code = status_code
        super().__init__(message)


def create_invitation(email: str, role: str, project_id: str, invited_by: str):
    email = email.strip().lower()

    if role not in ("member", "tester", "developer"):
        raise InvitationError("Invalid invitation role", 400)

    project_ref = db.collection(PROJECTS).document(project_id)
    project = project_ref.get()

    if not project.exists:
        raise InvitationError("Project not found", 404)

    project_data = project.to_dict() or {}

    if project_data.get("manager_id") != invited_by:
        raise InvitationError("Only the project manager can invite members", 403)

    existing = (
        db.collection(COLLECTION)
        .where("project_id", "==", project_id)
        .where("email", "==", email)
        .where("status", "==", "pending")
        .stream()
    )

    for invitation in existing:
        data = invitation.to_dict() or {}
        expires_at = data.get("expires_at")

        if expires_at and expires_at <= datetime.now(timezone.utc):
            invitation.reference.update({"status": "expired"})
        else:
            raise InvitationError("A pending invitation already exists", 409)

    invitation_data = {
        "email": email,
        "role": role,
        "project_id": project_id,
        "invited_by": invited_by,
        "status": "pending",
        "expires_at": datetime.now(timezone.utc) + timedelta(days=7)
    }

    result = db.collection(COLLECTION).add(invitation_data)

    return {"id": result[1].id, **invitation_data}


def get_invitations(user_id: str, user_email: str):
    user_email = user_email.strip().lower()

    sent = (
        db.collection(COLLECTION)
        .where("invited_by", "==", user_id)
        .stream()
    )

    received = (
        db.collection(COLLECTION)
        .where("email", "==", user_email)
        .stream()
    )

    invitations = {}

    for doc in list(sent) + list(received):
        invitations[doc.id] = {"id": doc.id, **(doc.to_dict() or {})}

    # Add names so the screen can say who invited you to what.
    for invitation in invitations.values():
        project = db.collection(PROJECTS).document(invitation["project_id"]).get()
        inviter = db.collection("users").document(invitation["invited_by"]).get()

        invitation["project_name"] = (
            (project.to_dict() or {}).get("name") if project.exists else None
        )
        invitation["invited_by_name"] = (
            (inviter.to_dict() or {}).get("full_name") if inviter.exists else None
        )

    return list(invitations.values())


def _get_pending_invitation(invitation_id: str, user_email: str):
    ref = db.collection(COLLECTION).document(invitation_id)
    document = ref.get()

    if not document.exists:
        raise InvitationError("Invitation not found", 404)

    data = document.to_dict() or {}

    if data.get("email", "").lower() != user_email.strip().lower():
        raise InvitationError("This invitation belongs to another user", 403)

    if data.get("status") != "pending":
        raise InvitationError("Invitation is no longer pending", 400)

    expires_at = data.get("expires_at")

    if expires_at and expires_at <= datetime.now(timezone.utc):
        ref.update({"status": "expired"})
        raise InvitationError("Invitation has expired", 400)

    return ref, data


def accept_invitation(invitation_id: str, user_id: str, user_email: str):
    invitation_ref, data = _get_pending_invitation(
        invitation_id, user_email
    )

    project_ref = db.collection(PROJECTS).document(data["project_id"])
    project = project_ref.get()

    if not project.exists:
        raise InvitationError("Project no longer exists", 404)

    project_data = project.to_dict() or {}
    member_ids = project_data.get("member_ids", [])

    if user_id not in member_ids:
        project_ref.update({"member_ids": member_ids + [user_id]})

    invitation_ref.update({"status": "accepted"})

    return {
        "id": invitation_id,
        "status": "accepted",
        "project_id": data["project_id"]
    }


def reject_invitation(invitation_id: str, user_email: str):
    invitation_ref, data = _get_pending_invitation(
        invitation_id, user_email
    )

    invitation_ref.update({"status": "rejected"})

    return {
        "id": invitation_id,
        "status": "rejected"
    }
