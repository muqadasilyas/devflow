from app.shared.exceptions import DevFlowException
from fastapi import APIRouter, Depends
from datetime import datetime, timezone
from app.middleware.auth import get_current_user, get_firebase_user
from app.core.firebase import db
from app.modules.users.schemas import UserProfileCreate, UserProfileUpdate
from app.modules.users.policy import signup_problem
router = APIRouter(
    prefix="/api/users",
    tags=["Users"]
)


@router.get("/me")
def get_my_profile(
    current_user: dict = Depends(get_current_user)
):
    uid = current_user["uid"]

    user_ref = db.collection("users").document(uid)
    user_doc = user_ref.get()

    if not user_doc.exists:
        raise DevFlowException("User profile not found", 404)

    return user_doc.to_dict()


@router.post("/profile")
def create_user_profile(
    profile: UserProfileCreate,
    current_user: dict = Depends(get_firebase_user)
):
    problem = signup_problem(current_user.get("email"), profile.role.value)

    if problem:
        raise DevFlowException(problem, 403)
    uid = current_user["uid"]

    user_ref = db.collection("users").document(uid)

    if user_ref.get().exists:
        raise DevFlowException("User profile already exists", 409)

    now = datetime.now(timezone.utc)

    user_data = {
        "uid": uid,
        "email": current_user.get("email"),
        "full_name": profile.full_name,
        "photo_url": str(profile.photo_url) if profile.photo_url else None,
        "role": profile.role.value,
        "created_at": now,
        "updated_at": now
    }

    user_ref.set(user_data)

    return {
        "message": "User profile created successfully",
        "user": user_data
    }


@router.put("/me")
def update_my_profile(
    profile: UserProfileUpdate,
    current_user: dict = Depends(get_current_user)
):
    uid = current_user["uid"]

    user_ref = db.collection("users").document(uid)

    if not user_ref.get().exists:
        raise DevFlowException("User profile not found", 404)

    update_data = profile.model_dump(exclude_unset=True, mode="json")

    if not update_data:
        raise DevFlowException("No fields provided for update", 400)

    update_data["updated_at"] = datetime.now(timezone.utc)

    user_ref.update(update_data)

    updated_user = user_ref.get()

    return {
        "message": "Profile updated successfully",
        "user": updated_user.to_dict()
    }