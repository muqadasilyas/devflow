
from fastapi import APIRouter, Depends, HTTPException
from app.modules.activities.service import record_activity
from app.modules.notifications.service import notify
from app.modules.project.service import find_user_by_email, get_project_by_id
from app.middleware.auth import get_current_user
from app.modules.invitations.schemas import InvitationCreate
from app.modules.invitations.service import (
    InvitationError,
    create_invitation,
    get_invitations,
    accept_invitation,
    reject_invitation
)


router = APIRouter(
    prefix="/api/invitations",
    tags=["Invitations"]
)


def handle_error(error):
    raise HTTPException(
        status_code=error.status_code,
        detail=str(error)
    )


@router.post("")
def send_invitation(
    payload: InvitationCreate,
    current_user: dict = Depends(get_current_user)
):
    try:
        invitation = create_invitation(
            payload.email,
            payload.role,
            payload.project_id,
            current_user["uid"]
        )
        project = get_project_by_id(payload.project_id) or {}
        record_activity(
            payload.project_id, current_user, "team", "invited",
            invitation["email"], invitation["id"]
        )

        # If the person already has an account, tell them right away.
        invited_user = find_user_by_email(invitation["email"])

        if invited_user:
            notify(
                invited_user["uid"], "project_update",
                "You were invited to a project",
                f"Invitation to join {project.get('name', 'a project')}. "
                "Open Team to accept or decline.",
                "/team"
            )
        return {
            "success": True,
            "message": "Invitation created successfully",
            "data": invitation
        }

    except InvitationError as error:
        handle_error(error)


@router.get("")
def list_invitations(
    current_user: dict = Depends(get_current_user)
):
    email = current_user.get("email")

    if not email:
        raise HTTPException(status_code=400, detail="User email not available")

    invitations = get_invitations(current_user["uid"], email)

    return {
        "success": True,
        "message": "Invitations retrieved successfully",
        "data": invitations
    }


@router.post("/{invitation_id}/accept")
def accept(
    invitation_id: str,
    current_user: dict = Depends(get_current_user)
):
    email = current_user.get("email")

    if not email:
        raise HTTPException(status_code=400, detail="User email not available")

    try:
        result = accept_invitation(
            invitation_id, current_user["uid"], email
        )
        record_activity(
            result["project_id"], current_user, "team",
            "accepted the invitation to join the project"
        )
        project = get_project_by_id(result["project_id"]) or {}
        inviter = project.get("manager_id")

        if inviter and inviter != current_user["uid"]:
            notify(
                inviter, "project_update", "Invitation accepted",
                f"{current_user.get('email')} joined {project.get('name', 'your project')}",
                f"/projects/{result['project_id']}"
            )
        return {
            "success": True,
            "message": "Invitation accepted successfully",
            "data": result
        }

    except InvitationError as error:
        handle_error(error)


@router.post("/{invitation_id}/reject")
def reject(
    invitation_id: str,
    current_user: dict = Depends(get_current_user)
):
    email = current_user.get("email")

    if not email:
        raise HTTPException(status_code=400, detail="User email not available")

    try:
        result = reject_invitation(invitation_id, email)

        return {
            "success": True,
            "message": "Invitation rejected successfully",
            "data": result
        }

    except InvitationError as error:
        handle_error(error)
