from fastapi import APIRouter, Depends, HTTPException
from app.middleware.auth import get_current_user
from app.core.firebase import db
from app.modules.users.schemas import UserProfileCreate, UserProfileUpdate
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
        raise HTTPException(
            status_code=404,
            detail="User profile not found"
        )

    return user_doc.to_dict()

@router.post("/profile")
def create_user_profile(
    profile: UserProfileCreate,
    current_user: dict = Depends(get_current_user)
):
    uid = current_user["uid"]

    user_ref = db.collection("users").document(uid)

    if user_ref.get().exists:
        raise HTTPException(
            status_code=409,
            detail="User profile already exists"
        )

    user_data = {
        "uid": uid,
        "email": current_user.get("email"),
        "full_name": profile.full_name,
        "photo_url": profile.photo_url,
        "role": "developer"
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
        raise HTTPException(
            status_code=404,
            detail="User profile not found"
        )

    update_data = profile.model_dump(exclude_unset=True)

    if not update_data:
        raise HTTPException(
            status_code=400,
            detail="No fields provided for update"
        )

    user_ref.update(update_data)

    updated_user = user_ref.get()

    return {
        "message": "Profile updated successfully",
        "user": updated_user.to_dict()
    }