import logging

from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from firebase_admin import auth
from app.core.firebase import db

security = HTTPBearer()


def get_firebase_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Verify the Firebase ID token only.

    Used by routes that must work before a Firestore profile exists
    (for example, creating the profile right after sign-up).
    """
    try:
        return auth.verify_id_token(credentials.credentials)
    except Exception as error:
        logging.getLogger(__name__).warning("Token verification failed: %s", error)

        raise HTTPException(
            status_code=401,
            detail="Invalid or expired authentication token"
        )


def get_current_user(
    decoded_token: dict = Depends(get_firebase_user)
):
    """Verify the token and load the user's profile role from Firestore."""
    user_doc = db.collection("users").document(decoded_token["uid"]).get()

    if not user_doc.exists:
        raise HTTPException(
            status_code=404,
            detail="User profile not found"
        )

    user_data = user_doc.to_dict()
    decoded_token["role"] = user_data.get("role", "member")

    return decoded_token