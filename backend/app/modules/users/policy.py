"""Sign-up rules that must be enforced on the server."""
import os


def _from_env(name: str, default: str = "") -> set:
    value = os.getenv(name, default)
    return {item.strip().lower() for item in value.split(",") if item.strip()}


def signup_problem(email: str, role: str):
    """Return why this sign-up is not allowed, or None if it is.

    Precondition: email comes from a verified Firebase token.
    """
    email = (email or "").strip().lower()

    if email.split("@")[-1] not in _from_env("ALLOWED_EMAIL_DOMAINS", "gmail.com"):
        return "This email domain is not allowed"


    return None