"""
Radiology Platform - One-time admin user creation script.

Run ONCE from the backend folder:

    python create_admin.py

It creates (if missing) a user with:

    username: admin
    password: admin123
    role:     ADMIN

If the user already exists, it will NOT overwrite the existing password.
Change the password by editing ADMIN_PASSWORD below, then re-running.
"""

from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models import User
from app.security import hash_password


ADMIN_USERNAME = "admin"
ADMIN_PASSWORD = "admin123"
ADMIN_ROLE = "ADMIN"
ADMIN_FULL_NAME = "System Administrator"


def main() -> None:
    db: Session = SessionLocal()
    try:
        existing = (
            db.query(User)
            .filter(User.username == ADMIN_USERNAME)
            .first()
        )

        if existing:
            print(
                f"User '{ADMIN_USERNAME}' already exists (id={existing.id}). "
                "Not overwriting."
            )
            return

        user = User(
            username=ADMIN_USERNAME,
            password_hash=hash_password(ADMIN_PASSWORD),
            role=ADMIN_ROLE,
            full_name=ADMIN_FULL_NAME,
            active=True,
        )

        db.add(user)
        db.commit()
        db.refresh(user)

        print(
            f"Created admin user: id={user.id}, username={user.username}, role={user.role}"
        )
        print("Login with:", ADMIN_USERNAME, "/", ADMIN_PASSWORD)
    finally:
        db.close()


if __name__ == "__main__":
    main()