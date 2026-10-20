"""Create the database schema.

Idempotent: safe to run repeatedly. Uses SQLAlchemy's ``create_all`` which
only creates missing tables; it does not alter existing ones. Schema
evolution beyond the initial create will be handled by Alembic when it is
introduced (Batch 10 at the earliest).
"""

from __future__ import annotations

import sys
from pathlib import Path

# Make ``app`` importable when this script is run directly.
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.config import get_settings  # noqa: E402
from app.db.base import Base  # noqa: E402
from app.db.session import get_engine  # noqa: E402
from app import models  # noqa: E402,F401  (import for side-effect: model registration)


def main() -> int:
    settings = get_settings()
    engine = get_engine()
    Base.metadata.create_all(bind=engine)

    print(f"Database schema initialized at: {settings.database_url}")
    print("Tables:")
    for table in sorted(Base.metadata.tables):
        print(f"  - {table}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())