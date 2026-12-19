
from fastapi import APIRouter, Depends, HTTPException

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
