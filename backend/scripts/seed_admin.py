"""Create the first admin user.

Usage::

    python scripts/seed_admin.py --email admin@example.com --name "Admin"
    # Password is read from the ADMIN_PASSWORD environment variable, or
    # prompted interactively if that is not set.

Idempotent: if a user with the given email already exists, the script
reports it and exits without modifying anything.
"""

from __future__ import annotations

import argparse
import getpass
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.constants import Role  # noqa: E402
from app.core.security import hash_password  # noqa: E402
from app.db.base import Base  # noqa: E402
from app.db.repositories.users import UserRepository  # noqa: E402
from app.db.session import get_engine, get_session_factory  # noqa: E402
from app.models.user import User  # noqa: E402
from app import models  # noqa: E402,F401  (side-effect: register models)


def _resolve_password() -> str:
    password = os.environ.get("ADMIN_PASSWORD", "")
    if password:
        return password
    password = getpass.getpass("Admin password: ")
    confirmation = getpass.getpass("Confirm password: ")
    if password != confirmation:
        raise SystemExit("Passwords do not match")
    if len(password) < 12:
        raise SystemExit("Password must be at least 12 characters")
    return password


def main() -> int:
    parser = argparse.ArgumentParser(description="Create the first admin user.")
    parser.add_argument("--email", required=True)
    parser.add_argument("--name", default="Administrator")
    args = parser.parse_args()

    Base.metadata.create_all(bind=get_engine(), checkfirst=True)

    session = get_session_factory()()
    try:
        repo = UserRepository(session)
        existing = repo.by_email(args.email.lower())
        if existing is not None:
            print(f"User {args.email} already exists (id={existing.id}); no change.")
            return 0

        password = _resolve_password()
        user = User(
            email=args.email.lower(),
            full_name=args.name,
            password_hash=hash_password(password),
            role=Role.ADMIN.value,
        )
        repo.add(user)
        session.commit()
        print(f"Created admin user: {user.email} (id={user.id})")
        return 0
    finally:
        session.close()


if __name__ == "__main__":
    raise SystemExit(main())