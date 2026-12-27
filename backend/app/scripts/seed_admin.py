"""Run from backend/ with uv run --frozen python -m app.scripts.seed_admin."""
from uuid import uuid4

from pydantic import EmailStr, TypeAdapter
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import SessionLocal
from app.core.security import hash_password
from app.models import User


def seed_admin(db: Session) -> None:
    settings = get_settings()
    email = settings.ADMIN_EMAIL.strip()
    password = settings.ADMIN_PASSWORD.get_secret_value()
    if not email or not password.strip():
        print("Admin seed skipped. Set both ADMIN_EMAIL and ADMIN_PASSWORD.")
        return

    if len(password) < 8:
        raise ValueError("ADMIN_PASSWORD must be at least 8 characters")

    email = TypeAdapter(EmailStr).validate_python(email)
    user = db.scalar(select(User).where(User.email == email))
    if user is None:
        user = User(username=f"admin_{uuid4().hex}", email=email)
        db.add(user)
    user.hashed_password = hash_password(password)
    user.role = "admin"
    db.commit()
    print(f"Admin account ready: {email}")


if __name__ == "__main__":
    with SessionLocal() as db:
        seed_admin(db)
