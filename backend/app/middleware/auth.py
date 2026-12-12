from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from firebase_admin import auth
from app.core.firebase import db

security = HTTPBearer()

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    token = credentials.credentials

    try:
        decoded_token = auth.verify_id_token(token)
        uid = decoded_token["uid"]

        user_doc = db.collection("users").document(uid).get()

        if not user_doc.exists:
            raise HTTPException(
                status_code=404,
                detail="User profile not found"
            )

        user_data = user_doc.to_dict()

        decoded_token["role"] = user_data.get("role", "member")

        return decoded_token

    except Exception as error:
        print("Firebase token verification error:", str(error))

        raise HTTPException(
            status_code=401,
            detail="Invalid or expired authentication token"
        )